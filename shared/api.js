export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest(apiBase, path, { token, fetchImpl = globalThis.fetch, ...options } = {}) {
  const base = String(apiBase || "/api").replace(/\/$/, "");
  let response;
  try {
    response = await fetchImpl(`${base}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Can't reach Call Fuel's API. Check the API URL and try again.");
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await response.json() : null;
  if (!response.ok) {
    const message = body?.message || body?.detail || body?.error;
    throw new ApiError(message || `Request failed (${response.status}).`, response.status);
  }
  if (response.status !== 204 && !isJson) {
    throw new ApiError(
      "The API returned a non-JSON response. Check the deployed app's API URL and proxy configuration.",
      response.status,
    );
  }
  return body;
}

export function collection(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.items || payload?.content || payload?.data || [];
}

export function createApi(apiBase, fetchImpl = globalThis.fetch) {
  const request = (path, options = {}) => apiRequest(apiBase, path, { ...options, fetchImpl });
  return {
    providers: (signal) => request("/public/providers", { signal }),
    services: (providerId, signal) =>
      request(`/public/services${providerId ? `?providerId=${encodeURIComponent(providerId)}` : ""}`, { signal }),
    stations: (filters = {}, signal) => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
      });
      return request(`/public/stations${params.size ? `?${params}` : ""}`, { signal });
    },
    login: (email, password, signal) =>
      request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }), signal }),
    register: (details, signal) =>
      request("/auth/register", { method: "POST", body: JSON.stringify(details), signal }),
    me: (token, signal) => request("/auth/me", { token, signal }),
    vehicles: (token, signal) => request("/vehicles", { token, signal }),
    createVehicle: (token, details) =>
      request("/vehicles", { token, method: "POST", body: JSON.stringify(details) }),
    updateOutletAvailability: (token, stationId, availability) =>
      request(`/outlet/stations/${encodeURIComponent(stationId)}/availability`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ availability: availability === true || availability === "true" }),
      }),
    updateProvider: (token, providerId, details) =>
      request(`/admin/providers/${encodeURIComponent(providerId)}`, {
        token,
        method: "PUT",
        body: JSON.stringify(details),
      }),
    adminProviders: (token, signal) => request("/admin/providers", { token, signal }),
    createBooking: (token, details) =>
      request("/bookings", { token, method: "POST", body: JSON.stringify(details) }),
    bookings: (token, signal) => request("/consumer/bookings", { token, signal }),
    registerPushToken: (token, pushToken, platform) =>
      request("/notifications/push-token", {
        token,
        method: "POST",
        body: JSON.stringify({ token: pushToken, platform }),
      }),
    deletePushTokens: (token) => request("/notifications/push-token", { token, method: "DELETE" }),
    dashboard: (token, role, signal) => {
      const target = role === "SUPER_ADMIN" ? "admin" : role.toLowerCase();
      return request(`/dashboard/${target}`, { token, signal });
    },
  };
}

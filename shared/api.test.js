import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, createApi } from "./api.js";

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => "application/json" },
  json: async () => body,
});

afterEach(() => vi.restoreAllMocks());

describe("shared API client", () => {
  it("encodes provider, service, and vehicle station filters", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse([]));
    const api = createApi("https://callfuel.example/api/", fetchImpl);

    await api.stations({
      providerId: "Jio bp",
      service: "ev-charging",
      vehicle: "ELECTRIC_TWO_WHEELER",
      radiusKm: null,
    });

    expect(fetchImpl.mock.calls[0][0]).toBe(
      "https://callfuel.example/api/public/stations?providerId=Jio+bp&service=ev-charging&vehicle=ELECTRIC_TWO_WHEELER",
    );
  });

  it("sends bearer auth and boolean outlet availability", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ availability: false }));
    const api = createApi("/api", fetchImpl);

    await api.updateOutletAvailability("secret-token", 17, false);

    expect(fetchImpl.mock.calls[0][1]).toMatchObject({
      method: "PATCH",
      headers: {
        Authorization: "Bearer secret-token",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ availability: false }),
    });
  });

  it("passes abort signals through authentication requests", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ token: "token", user: {} }));
    const api = createApi("/api", fetchImpl);
    const loginSignal = new AbortController().signal;
    const registerSignal = new AbortController().signal;

    await api.login("person@example.com", "password", loginSignal);
    await api.register({ displayName: "Person" }, registerSignal);

    expect(fetchImpl.mock.calls[0][1].signal).toBe(loginSignal);
    expect(fetchImpl.mock.calls[1][1].signal).toBe(registerSignal);
  });

  it("surfaces API errors with the HTTP status", async () => {
    const api = createApi("/api", vi.fn().mockResolvedValue(jsonResponse({ message: "Access denied" }, 403)));

    await expect(api.dashboard("token", "CONSUMER")).rejects.toMatchObject({
      name: "ApiError",
      message: "Access denied",
      status: 403,
    });
  });

  it("preserves abort errors and reports network failures", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    const abortingApi = createApi("/api", vi.fn().mockRejectedValue(abort));
    await expect(abortingApi.providers()).rejects.toBe(abort);

    const offlineApi = createApi("/api", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(offlineApi.providers()).rejects.toBeInstanceOf(ApiError);
  });
});

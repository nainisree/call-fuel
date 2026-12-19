import { createApi, collection, ApiError } from "../shared/api.js";

export const api = createApi(import.meta.env.VITE_API_BASE_URL || "/api");
export { collection, ApiError };

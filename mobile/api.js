import { Platform } from "react-native";
import { createApi, collection } from "../shared/api.js";

const defaultApiUrl = Platform.OS === "android"
  ? "http://10.0.2.2:8080/api"
  : "http://localhost:8080/api";

export const api = createApi(process.env.EXPO_PUBLIC_API_URL || defaultApiUrl);
export { collection };

import { AUTH_MODES } from "../constants/http.constants.js";
import { SessionManagerService } from "./session-manager.service.js";

const resolveUrl = ({ url, pathParams = {}, query = {} }) => {
  let finalUrl = url;
  for (const [key, val] of Object.entries(pathParams || {})) {
    finalUrl = finalUrl.replace(`:${key}`, encodeURIComponent(val));
  }
  const search = new URLSearchParams();
  for (const [key, val] of Object.entries(query || {})) {
    if (val !== undefined && val !== null && val !== "") {
      search.set(key, String(val));
    }
  }
  const qs = search.toString();
  return qs ? `${finalUrl}${finalUrl.includes("?") ? "&" : "?"}${qs}` : finalUrl;
};

const prepareFetchInit = ({ endpoint, body = null, headers = {}, signal = null }) => {
  const method = (endpoint.method || "GET").toUpperCase();
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const hasBody = body !== null && body !== undefined && !["GET", "HEAD"].includes(method);

  const composedHeaders = {
    Accept: "application/json",
    ...(hasBody && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...headers,
  };

  if (endpoint.auth === AUTH_MODES.BEARER) {
    const token = SessionManagerService.getAccessToken();
    if (token) composedHeaders.Authorization = `Bearer ${token}`;
  }

  const init = {
    method,
    headers: composedHeaders,
    cache: "no-store",
  };
  if (signal) init.signal = signal;
  if (hasBody) init.body = isFormData ? body : JSON.stringify(body);
  return init;
};

export { resolveUrl, prepareFetchInit };

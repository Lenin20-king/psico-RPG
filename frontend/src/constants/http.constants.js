const rawApiUrl = process.env.DEV_LAB_API_URL;
// En imagen única (nube/producción), usar SAME_ORIGIN ("") para que el host sea 100% dinámico
const API_BASE_URL =
  rawApiUrl === "SAME_ORIGIN"
    ? ""
    : rawApiUrl !== undefined && rawApiUrl !== ""
      ? rawApiUrl
      : "http://127.0.0.1:8090";

const HTTP_METHOD = {
  GET: "GET",
  POST: "POST",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
};

const AUTH_MODES = {
  NONE: "NONE",
  BEARER: "Bearer",
};

const ERROR_TYPE = {
  SERVER_ERROR: "SERVER_ERROR",
  CLIENT_ERROR: "CLIENT_ERROR",
  NETWORK_ERROR: "NETWORK_ERROR",
  SESSION_ERROR: "SESSION_ERROR",
};

const LEVEL = {
  INFO: "INFO",
  DEBUG: "DEBUG",
  WARN: "WARN",
  ERROR: "ERROR",
};

export { API_BASE_URL, HTTP_METHOD, AUTH_MODES, ERROR_TYPE, LEVEL };


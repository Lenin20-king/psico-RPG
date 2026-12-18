import { ERROR_TYPE } from "../constants/http.constants.js";
import { HttpErrorService } from "./http-error.service.js";
import { prepareFetchInit, resolveUrl } from "./request-mapper.service.js";
import {
  mapErrorResponse,
  mapSuccessResponse,
  normalizeDetails,
  readResponseBody,
} from "./response-mapper.service.js";
import { SessionManagerService } from "./session-manager.service.js";

class HttpService {
  static #controllers = new Set();

  static async request({ endpoint, pathParams, query, body = null, headers = {}, timeoutMs = 15000 }) {
    const url = resolveUrl({ url: endpoint.url, pathParams, query });
    const infoService = { url, method: endpoint.method };
    const controller = new AbortController();
    this.#controllers.add(controller);

    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const activePatient = SessionManagerService.getActivePatient();
      const mergedHeaders = {
        ...headers,
        ...(SessionManagerService.isPsychologist() && activePatient?.id
          ? { "X-Patient-Id": activePatient.id }
          : {}),
      };
      const init = prepareFetchInit({ endpoint, body, headers: mergedHeaders, signal: controller.signal });
      const response = await fetch(url, init);
      const payload = await readResponseBody(response);

      if (!response.ok) {
        const type =
          response.status === 401
            ? ERROR_TYPE.SESSION_ERROR
            : response.status >= 500
              ? ERROR_TYPE.SERVER_ERROR
              : ERROR_TYPE.CLIENT_ERROR;

        const err = new HttpErrorService({
          type,
          status: response.status,
          code: payload?.code || `HTTP_${response.status}`,
          message: payload?.message || "Error al procesar la petición",
          folio: payload?.folio || response.headers.get("X-Folio") || "",
          details: normalizeDetails(payload?.details, payload?.code),
          infoService,
        });
        err.log();

        if (err.isAuthError() && SessionManagerService.getAccessToken()) {
          SessionManagerService.removeSession();
          window.dispatchEvent(new CustomEvent("session:expired"));
        }
        return mapErrorResponse(err);
      }

      return mapSuccessResponse({ response, payload, infoService });
    } catch (rawErr) {
      const err = new HttpErrorService({
        type: ERROR_TYPE.NETWORK_ERROR,
        status: 0,
        code: rawErr.name === "AbortError" ? "REQUEST_ABORTED" : "NETWORK_ERROR",
        message:
          rawErr.name === "AbortError"
            ? "La petición tardó demasiado o fue cancelada"
            : "No se pudo conectar con el servidor",
        infoService,
        cause: rawErr,
      });
      err.log();
      return mapErrorResponse(err);
    } finally {
      clearTimeout(timeoutId);
      this.#controllers.delete(controller);
    }
  }

  static cancelPending() {
    this.#controllers.forEach((c) => c.abort());
    this.#controllers.clear();
  }
}

export { HttpService };

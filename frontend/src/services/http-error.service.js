import { ERROR_TYPE, LEVEL } from "../constants/http.constants.js";
import { logger } from "../utils/logger.js";

class HttpErrorService extends Error {
  constructor({ type = ERROR_TYPE.CLIENT_ERROR, status = 0, code = "ERROR", message = "Error de comunicación", details = [], folio = "", infoService = null, cause } = {}) {
    super(message, { cause });
    this.name = "HttpErrorService";
    this.type = type;
    this.status = status;
    this.code = code;
    this.details = details;
    this.folio = folio;
    this.infoService = infoService;
  }

  isAuthError() {
    return this.status === 401;
  }

  isRetryable() {
    return [ERROR_TYPE.NETWORK_ERROR, ERROR_TYPE.SERVER_ERROR].includes(this.type);
  }

  log() {
    logger({
      functionName: "HttpErrorService",
      level: LEVEL.ERROR,
      folio: this.folio,
      message: `${this.code} (${this.status}): ${this.message}`,
      data: this.details,
      isShow: true,
    });
  }
}

export { HttpErrorService };

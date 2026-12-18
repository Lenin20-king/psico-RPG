import { LEVEL } from "../constants/http.constants.js";
import { logger } from "../utils/logger.js";

class StorageService {
  static get({ key }) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : null;
    } catch (err) {
      logger({ functionName: "StorageService.get", message: "Error al leer storage", data: err, level: LEVEL.ERROR, isShow: true });
      return null;
    }
  }

  static set({ key, value }) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      logger({ functionName: "StorageService.set", message: "Error al guardar storage", data: err, level: LEVEL.ERROR, isShow: true });
    }
  }

  static remove({ key }) {
    try {
      sessionStorage.removeItem(key);
    } catch (err) {
      logger({ functionName: "StorageService.remove", message: "Error al borrar storage", data: err, level: LEVEL.ERROR, isShow: true });
    }
  }

  static clear() {
    try {
      sessionStorage.clear();
    } catch (err) {
      logger({ functionName: "StorageService.clear", message: "Error al limpiar storage", data: err, level: LEVEL.ERROR, isShow: true });
    }
  }
}

export { StorageService };

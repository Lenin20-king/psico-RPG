import { StorageService } from "./storage.service.js";

class SessionManagerService {
  // Paciente activo SOLO en memoria (al recargar la página se borra automáticamente)
  static #activePatient = null;

  static saveSession({ accessToken, user }) {
    StorageService.set({ key: "routine_token", value: accessToken });
    StorageService.set({ key: "routine_user", value: user });
  }

  static getAccessToken() {
    return StorageService.get({ key: "routine_token" });
  }

  static getUser() {
    return StorageService.get({ key: "routine_user" });
  }

  static updateUser(partial) {
    const current = this.getUser() || {};
    StorageService.set({ key: "routine_user", value: { ...current, ...partial } });
  }

  static setActivePatient(patient) {
    this.#activePatient = patient ? { id: patient.id, fullName: patient.fullName, username: patient.username } : null;
  }

  static getActivePatient() {
    return this.#activePatient;
  }

  static clearActivePatient() {
    this.#activePatient = null;
  }

  static isExpiredToken() {
    try {
      const token = this.getAccessToken();
      if (!token) return true;
      const [, payloadB64] = token.split(".");
      const { exp } = JSON.parse(atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/")));
      return Date.now() >= exp * 1000;
    } catch {
      return true;
    }
  }

  static isAuthenticated() {
    return Boolean(this.getAccessToken()) && !this.isExpiredToken();
  }

  static isPsychologist() {
    return this.getUser()?.role === "PSYCHOLOGIST";
  }

  static removeSession() {
    this.#activePatient = null;
    StorageService.remove({ key: "routine_token" });
    StorageService.remove({ key: "routine_user" });
  }
}

export { SessionManagerService };

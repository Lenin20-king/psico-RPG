import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "./http.service.js";

const BELL_SETTING_KEY = "routine_test_bell_enabled";
const NOTIF_ENABLED_KEY = "routine_notifications_enabled";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
};

const withTimeout = (promise, ms = 1800) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

class PushService {
  static isTestBellEnabled() {
    const val = localStorage.getItem(BELL_SETTING_KEY);
    return val === null ? true : val === "1";
  }

  static setTestBellEnabled(enabled) {
    localStorage.setItem(BELL_SETTING_KEY, enabled ? "1" : "0");
  }

  static isNotificationsEnabled() {
    const val = localStorage.getItem(NOTIF_ENABLED_KEY);
    return val === null ? true : val === "1";
  }

  static setNotificationsEnabled(enabled) {
    localStorage.setItem(NOTIF_ENABLED_KEY, enabled ? "1" : "0");
  }

  static getPermissionStatus() {
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission; // 'granted' | 'denied' | 'default'
  }

  static async registerAndSubscribe() {
    if (!("Notification" in window)) {
      return { ok: false, reason: "Tu navegador no soporta la API de notificaciones." };
    }

    // Pedir permiso inmediatamente dentro del gesto del usuario (clave en Safari/iOS)
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }
    if (permission !== "granted") {
      return {
        ok: false,
        reason:
          permission === "denied"
            ? "Permiso bloqueado en el navegador. Habilita notificaciones para este sitio en los ajustes del navegador."
            : "No se otorgó permiso de notificaciones.",
      };
    }

    let reg = null;
    if ("serviceWorker" in navigator) {
      try {
        reg = await withTimeout(navigator.serviceWorker.register("/sw.js"), 2000);
        await withTimeout(navigator.serviceWorker.ready, 2000);
      } catch {
        reg = null;
      }
    }

    if (reg && "PushManager" in window) {
      try {
        const keyRes = await HttpService.request({ endpoint: ENDPOINTS.PUSH_VAPID });
        if (keyRes.isCorrect && keyRes.data?.publicKey) {
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(keyRes.data.publicKey),
            });
          }
          const json = sub.toJSON();
          await HttpService.request({
            endpoint: ENDPOINTS.PUSH_SUBSCRIBE,
            body: { endpoint: json.endpoint, keys: json.keys },
          });
        }
      } catch {
        // En HTTP local PushManager puede no estar disponible; usaremos fallback nativo
      }
    }

    return { ok: true, registration: reg };
  }

  static async unsubscribe() {
    if ("serviceWorker" in navigator) {
      try {
        const reg = await withTimeout(navigator.serviceWorker.getRegistration("/sw.js"), 1500);
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) await sub.unsubscribe();
      } catch {
        // ignore
      }
    }
  }

  static async showBrowserNotification(reg, title, body) {
    // 1. Intentar via Service Worker (funciona en móvil/PWA)
    if (reg && typeof reg.showNotification === "function") {
      try {
        await withTimeout(reg.showNotification(title, { body, tag: `test-${Date.now()}` }), 1500);
        return true;
      } catch {
        // fallback abajo
      }
    }
    // 2. Fallback directo con Notification API nativa del navegador
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  static async triggerTestNotification() {
    if (!this.isNotificationsEnabled()) {
      return { ok: false, message: "🔕 Las notificaciones están en OFF. Actívalas en Configuración (⚙️)." };
    }

    const subRes = await this.registerAndSubscribe();
    if (!subRes.ok) {
      return { ok: false, message: subRes.reason };
    }

    const apiRes = await HttpService.request({ endpoint: ENDPOINTS.PUSH_TEST });
    const title = apiRes.data?.title || "🔔 Notificación de prueba";
    const body = apiRes.data?.body || "Las notificaciones PWA están activas para tu cuenta.";

    if (apiRes.isCorrect && apiRes.data?.sent > 0) {
      return { ok: true, message: "🔔 Notificación Push enviada desde el servidor" };
    }

    const shown = await this.showBrowserNotification(subRes.registration, title, body);
    if (shown) {
      return { ok: true, message: "🔔 Notificación de prueba mostrada correctamente" };
    }

    return { ok: false, message: "No se pudo mostrar la notificación del sistema. Revisa permisos en tu navegador." };
  }
}

export { PushService };

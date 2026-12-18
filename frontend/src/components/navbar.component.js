import { AuthService } from "../services/auth.service.js";
import { PushService } from "../services/push.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";
import { showToast } from "./toast.component.js";

const PERMISSION_LABEL = {
  granted: "Concedido ✅",
  denied: "Bloqueado ❌",
  default: "Sin solicitar ⏳",
  unsupported: "No soportado",
};

const Navbar = ({ currentPath }) => {
  const user = SessionManagerService.getUser();
  if (!user) return "";

  const isPsycho = user.role === "PSYCHOLOGIST";
  const activePatient = SessionManagerService.getActivePatient();
  const hasPatient = Boolean(activePatient?.id);
  const notifOn = PushService.isNotificationsEnabled();
  const permStatus = PERMISSION_LABEL[PushService.getPermissionStatus()] || "—";

  const items = isPsycho
    ? [
        { path: "/patients", label: "Pacientes", icon: "👥", disabled: false },
        { path: "/", label: "Actividades", icon: "📋", disabled: !hasPatient },
        { path: "/completed", label: "Completadas", icon: "✅", disabled: !hasPatient },
        { path: "/therapy", label: "Citas", icon: "🗓️", disabled: !hasPatient },
        { path: "/questions-history", label: "Hist. Preguntas", icon: "📚", disabled: !hasPatient },
        { path: "/notes", label: "Notas", icon: "📝", disabled: !hasPatient },
        { path: "/arsenal", label: "Armas", icon: "⚔️", disabled: !hasPatient },
      ]
    : [
        { path: "/", label: "Hoy", icon: "📋", disabled: false },
        { path: "/arsenal", label: "Poderes/Armas", icon: "✨", disabled: false },
        { path: "/battle", label: "Batalla", icon: "⚔️", disabled: false },
        { path: "/therapy", label: "Citas", icon: "🗓️", disabled: false },
        { path: "/questions-history", label: "Hist. Preguntas", icon: "📚", disabled: false },
        { path: "/notes", label: "Notas", icon: "📝", disabled: false },
        { path: "/completed", label: "Completadas", icon: "✅", disabled: false },
      ];

  return `
    <header class="topbar">
      <div class="topbar-brand">
        <button type="button" class="brand-link" data-nav="${isPsycho ? "/patients" : "/"}">
          <strong>Routine RPG</strong>
        </button>
        <span class="role-tag ${isPsycho ? "role-psycho" : "role-patient"}">
          ${isPsycho ? (hasPatient ? `Paciente: ${activePatient.fullName}` : "Psicóloga · Sin paciente") : user.fullName || user.username}
        </span>
      </div>
      <nav class="topbar-nav">
        ${items
          .map(
            (i) =>
              `<button class="nav-btn ${currentPath === i.path ? "active" : ""}" data-nav="${i.path}" ${i.disabled ? "disabled title='Selecciona un paciente primero'" : ""}>${i.icon} ${i.label}</button>`,
          )
          .join("")}
        ${
          notifOn
            ? `<button class="nav-btn nav-bell" id="btn-test-bell" title="Lanzar notificación de prueba">🔔</button>`
            : ""
        }
        <div class="settings-wrap">
          <button class="nav-btn" id="btn-settings-menu" title="Configuración">⚙️</button>
          <div class="settings-dropdown hidden" id="settings-dropdown">
            <div class="settings-title">⚙️ Configuración</div>
            <label class="settings-row">
              <span>🔔 Notificaciones</span>
              <input type="checkbox" class="toggle-switch" id="toggle-notif-onoff" ${notifOn ? "checked" : ""} />
            </label>
            <div class="settings-meta">Permiso navegador: <strong>${permStatus}</strong></div>
          </div>
        </div>
        <button class="nav-btn nav-logout" id="btn-logout">Salir</button>
      </nav>
    </header>
    <nav class="bottom-nav">
      ${items
        .slice(0, 5)
        .map(
          (i) =>
            `<button class="bottom-nav-btn ${currentPath === i.path ? "active" : ""}" data-nav="${i.path}" ${i.disabled ? "disabled" : ""}>
              <span>${i.icon}</span><small>${i.label}</small>
            </button>`,
        )
        .join("")}
    </nav>
  `;
};

const bindNavbarEvents = (root, navigate) => {
  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      navigate(btn.dataset.nav);
    });
  });

  root.querySelector("#btn-test-bell")?.addEventListener("click", async () => {
    const res = await PushService.triggerTestNotification();
    showToast(res.message, res.ok ? "success" : "error");
  });

  const menuBtn = root.querySelector("#btn-settings-menu");
  const dropdown = root.querySelector("#settings-dropdown");
  menuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown?.classList.toggle("hidden");
  });

  document.addEventListener(
    "click",
    (e) => {
      if (dropdown && !dropdown.classList.contains("hidden") && !dropdown.contains(e.target) && e.target !== menuBtn) {
        dropdown.classList.add("hidden");
      }
    },
    { once: false },
  );

  root.querySelector("#toggle-notif-onoff")?.addEventListener("change", async (e) => {
    const enabled = e.target.checked;
    PushService.setNotificationsEnabled(enabled);
    if (enabled) {
      const r = await PushService.registerAndSubscribe();
      showToast(r.ok ? "🔔 Notificaciones ACTIVADAS (ON)" : r.reason, r.ok ? "success" : "error");
    } else {
      await PushService.unsubscribe();
      showToast("🔕 Notificaciones DESACTIVADAS (OFF)", "info");
    }
    navigate(window.location.pathname, { replace: true });
  });

  const logoutBtn = root.querySelector("#btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      AuthService.logout();
      navigate("/login");
    });
  }
};

export { Navbar, bindNavbarEvents };

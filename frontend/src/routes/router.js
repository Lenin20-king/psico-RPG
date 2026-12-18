import { bindNavbarEvents, Navbar } from "../components/navbar.component.js";
import { PageSkeleton } from "../components/skeleton.component.js";
import { SessionManagerService } from "../services/session-manager.service.js";
import { signal } from "../utils/rjx.js";

const activePathSignal = signal({ initialValue: "/" });

const createRouter = ({ rootEl, routes }) => {
  const navigate = async (targetPath, { replace = false } = {}) => {
    const isAuth = SessionManagerService.isAuthenticated();
    const user = SessionManagerService.getUser();
    const isPsycho = user?.role === "PSYCHOLOGIST";

    let path = targetPath || "/";
    if (!isAuth && path !== "/login") path = "/login";
    if (isAuth && path === "/login") path = isPsycho ? "/patients" : "/";
    if (isAuth && !isPsycho && !user?.onboardingCompleted && path !== "/onboarding") {
      path = "/onboarding";
    }
    // Psicóloga: si no hay paciente activo en memoria (ej. tras recargar), solo puede entrar a /patients
    if (isAuth && isPsycho && !SessionManagerService.getActivePatient()?.id && path !== "/patients") {
      path = "/patients";
    }

    const route = routes.find((r) => r.path === path) || routes.find((r) => r.path === (isPsycho ? "/patients" : "/"));
    activePathSignal.setState(route.path);

    if (replace) {
      window.history.replaceState(null, "", route.path);
    } else if (window.location.pathname !== route.path) {
      window.history.pushState(null, "", route.path);
    }

    const showNav = route.path !== "/login" && route.path !== "/onboarding";
    rootEl.innerHTML = `
      <div class="app-shell">
        ${showNav ? Navbar({ currentPath: route.path }) : ""}
        <main class="main-content" id="page-slot">
          ${route.skeleton ? route.skeleton() : PageSkeleton()}
        </main>
      </div>
    `;
    if (showNav) bindNavbarEvents(rootEl, navigate);

    const slot = rootEl.querySelector("#page-slot");
    try {
      await route.render({ container: slot, navigate });
    } catch (err) {
      slot.innerHTML = `<div class="card alert-error"><h3>Error al cargar la pantalla</h3><p>${err.message}</p></div>`;
    }
  };

  window.addEventListener("popstate", () => navigate(window.location.pathname, { replace: true }));
  window.addEventListener("session:expired", () => navigate("/login", { replace: true }));
  window.navigate = navigate;

  return { navigate, activePathSignal };
};

export { createRouter };

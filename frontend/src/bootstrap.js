import { createRouter } from "./routes/router.js";
import { routes } from "./routes/routes.js";
import styles from "./styles/main.css";

// Punto de entrada expuesto por Module Federation (./RoutineApp)
const mount = (containerEl) => {
  if (!document.getElementById("routine-rpg-styles")) {
    const styleTag = document.createElement("style");
    styleTag.id = "routine-rpg-styles";
    styleTag.textContent = styles;
    document.head.appendChild(styleTag);
  }

  const router = createRouter({ rootEl: containerEl, routes });
  router.navigate(window.location.pathname, { replace: true });
  return router;
};

export { mount };

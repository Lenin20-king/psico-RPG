import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const OnboardingPage = async ({ container, navigate }) => {
  const user = SessionManagerService.getUser();

  container.innerHTML = `
    <section class="auth-wrapper">
      <div class="card auth-card onboarding-card">
        <h1>Configura tu inicio</h1>
        <p class="muted">Escribe tu nombre, elige uno de los 6 animales y define tu horario de sesión. Recibirás <strong>3 poderes al azar</strong> al comenzar.</p>

        <form id="onboarding-form" class="form-stack">
          <label class="field">
            <span>Tu nombre (la psicóloga podrá editarlo después si es necesario)</span>
            <input type="text" name="patientName" value="${user?.fullName || ""}" placeholder="Ej. Alex" required minlength="2" />
          </label>

          <label class="field">
            <span>Nombre de tu animal</span>
            <input type="text" name="companionName" value="Kitsune" required minlength="2" />
          </label>

          <label class="field">
            <span>Elige tu animal (6 disponibles · 200 poderes únicos cada uno)</span>
            <select name="species">
              <option value="FOX">🦊 Zorro — Ágil y fuego místico</option>
              <option value="WOLF">🐺 Lobo — Fuerza y relámpago</option>
              <option value="OWL">🦉 Búho — Estrategia y calma lunar</option>
              <option value="DRAGON">🐉 Dragón — Poder ancestral y llamas</option>
              <option value="PANDA">🐼 Panda — Equilibrio, defensa y sanación zen</option>
              <option value="PANTHER">🐈‍⬛ Pantera — Sigilo, sombra y críticos letales</option>
            </select>
          </label>

          <hr class="divider" />
          <h3>Día de sesión con la psicóloga</h3>

          <label class="field-check">
            <input type="checkbox" name="isWeekly" checked />
            <span>Es cada semana</span>
          </label>

          <div class="grid-2">
            <label class="field">
              <span>Día de la semana</span>
              <select name="dayOfWeek">
                <option value="1">Lunes</option>
                <option value="2">Martes</option>
                <option value="3" selected>Miércoles</option>
                <option value="4">Jueves</option>
                <option value="5">Viernes</option>
                <option value="6">Sábado</option>
                <option value="0">Domingo</option>
              </select>
            </label>
            <label class="field">
              <span>Hora de sesión</span>
              <input type="time" name="sessionTime" value="17:00" required />
            </label>
          </div>

          <label class="field">
            <span>Modalidad</span>
            <select name="modality">
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">Presencial</option>
            </select>
          </label>

          <button type="submit" class="btn btn-primary btn-block">Comenzar aventura (Nivel 1 · 3 poderes al azar)</button>
        </form>
      </div>
    </section>
  `;

  const form = container.querySelector("#onboarding-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const res = await HttpService.request({
      endpoint: ENDPOINTS.COMPANION_SETUP,
      body: {
        patientName: fd.get("patientName"),
        companionName: fd.get("companionName"),
        species: fd.get("species"),
        isWeekly: fd.get("isWeekly") === "on",
        dayOfWeek: Number(fd.get("dayOfWeek")),
        sessionTime: fd.get("sessionTime"),
        modality: fd.get("modality"),
      },
    });

    if (!res.isCorrect) {
      showToast(res.message, "error");
      return;
    }

    SessionManagerService.updateUser({
      onboardingCompleted: true,
      fullName: String(fd.get("patientName") || user?.fullName || ""),
    });
    showToast("🎉 ¡Animal creado con 3 poderes al azar! Pide o propón actividades para empezar.", "success");
    navigate("/", { replace: true });
  });
};

export { OnboardingPage };

import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const SPECIES_EMOJI = { FOX: "🦊", WOLF: "🐺", OWL: "🦉", DRAGON: "🐉", PANDA: "🐼", PANTHER: "🐈‍⬛" };

const PatientsPage = async ({ container, navigate }) => {
  const res = await HttpService.request({ endpoint: ENDPOINTS.PATIENTS_LIST });
  if (!res.isCorrect) {
    container.innerHTML = `<div class="card"><p>${res.message}</p></div>`;
    return;
  }

  const { maxPatients, patients } = res.data;
  const active = SessionManagerService.getActivePatient();

  container.innerHTML = `
    <section class="card">
      <div class="section-header">
        <div>
          <h2>👥 Listado de Pacientes (${patients.length} / ${maxPatients} máx. en .env)</h2>
          <p class="muted">Selecciona un paciente activo para habilitar sus actividades, citas, preguntas, notas y armas. Si recargas la página, deberás seleccionarlo de nuevo.</p>
        </div>
        ${
          active
            ? `<button class="btn btn-ghost btn-sm" id="btn-clear-patient">Cambiar / desactivar</button>`
            : ""
        }
      </div>

      <div class="patients-grid mt-16">
        ${patients
          .map((p) => {
            const isSelected = active?.id === p.id;
            const icon = p.companion ? SPECIES_EMOJI[p.companion.species] || "🦊" : "🆕";
            return `
              <article class="card patient-card ${isSelected ? "patient-active" : ""}">
                <div class="patient-top">
                  <div class="patient-avatar">${icon}</div>
                  <div class="patient-info">
                    <h3>${p.fullName}</h3>
                    <p class="muted">@${p.username}</p>
                    <p class="muted">
                      ${
                        p.companion
                          ? `${p.companion.name} · Nv. ${p.companion.level} · 🏆 ${p.companion.wins}`
                          : "Aún no completa su configuración inicial"
                      }
                    </p>
                  </div>
                </div>

                <div class="patient-edit-row">
                  <input type="text" class="verify-note" data-rename-input="${p.id}" value="${p.fullName}" placeholder="Editar nombre del paciente" />
                  <button type="button" class="btn btn-ghost btn-sm" data-rename-btn="${p.id}">✏️ Guardar nombre</button>
                </div>

                <button type="button" class="btn ${isSelected ? "btn-success" : "btn-primary"} btn-block" data-select-patient="${p.id}">
                  ${isSelected ? "✅ Paciente activo (Entrar a su expediente)" : "👤 Seleccionar paciente"}
                </button>
              </article>
            `;
          })
          .join("")}
      </div>
    </section>
  `;

  container.querySelector("#btn-clear-patient")?.addEventListener("click", () => {
    SessionManagerService.clearActivePatient();
    navigate("/patients", { replace: true });
  });

  const byId = new Map(patients.map((p) => [p.id, p]));
  container.querySelectorAll("[data-select-patient]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = byId.get(btn.dataset.selectPatient);
      if (!p) return;
      SessionManagerService.setActivePatient(p);
      showToast(`Paciente activo: ${p.fullName}`, "success");
      navigate("/");
    });
  });

  container.querySelectorAll("[data-rename-btn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.renameBtn;
      const input = container.querySelector(`[data-rename-input="${id}"]`);
      const newName = input?.value?.trim();
      if (!newName || newName.length < 2) {
        showToast("Escribe un nombre válido (mín. 2 caracteres)", "error");
        return;
      }
      const r = await HttpService.request({
        endpoint: ENDPOINTS.PATIENTS_UPDATE_NAME,
        pathParams: { id },
        body: { fullName: newName },
      });
      if (r.isCorrect) {
        if (SessionManagerService.getActivePatient()?.id === id) {
          SessionManagerService.setActivePatient({ ...SessionManagerService.getActivePatient(), fullName: newName });
        }
        showToast("Nombre del paciente actualizado", "success");
        navigate("/patients", { replace: true });
      } else {
        showToast(r.message, "error");
      }
    });
  });
};

export { PatientsPage };

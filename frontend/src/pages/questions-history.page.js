import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const Q_STATUS_BADGE = {
  PENDING: { cls: "tag", label: "⏳ Pendiente" },
  IN_SESSION: { cls: "badge-level", label: "🗣️ En sesión" },
  ANSWERED: { cls: "badge-done", label: "✅ Contestada" },
  EXPIRED: { cls: "badge-danger", label: "☑️ Expirada (3+ días)" },
};

const QuestionsHistoryPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  let searchQuery = "";
  let statusFilter = "ALL";

  const loadAndRender = async () => {
    const qRes = await HttpService.request({
      endpoint: ENDPOINTS.QUESTIONS_LIST,
      query: searchQuery ? { search: searchQuery } : undefined,
    });

    if (!qRes.isCorrect) {
      container.innerHTML = `<div class="card"><p>${qRes.message}</p></div>`;
      return;
    }

    const allHistory = qRes.data?.history || [];
    const filtered =
      statusFilter === "ALL" ? allHistory : allHistory.filter((q) => q.status === statusFilter);

    container.innerHTML = `
      <section class="card">
        <div class="section-header">
          <div>
            <h2>📚 Historial de Preguntas (${filtered.length})</h2>
            <p class="muted">
              Busca cualquier pregunta por texto o por <strong>ID</strong> (ej. <code>Q-1234</code>).
              ${isPsycho ? "Como psicóloga puedes regresar preguntas expiradas o contestadas a Pendiente o En sesión." : "Las preguntas sin revisar por 3 días se marcan automáticamente como Expiradas."}
            </p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="/therapy">← Volver a Citas y Top 10</button>
        </div>

        <form id="qh-search-form" class="video-url-row mt-12">
          <input type="text" id="qh-search-input" value="${searchQuery}" placeholder="Buscar por texto o ID (Q-XXXX)..." />
          <select id="qh-status-filter" class="boss-select" style="flex:0 0 180px;">
            <option value="ALL" ${statusFilter === "ALL" ? "selected" : ""}>Todos los estados</option>
            <option value="PENDING" ${statusFilter === "PENDING" ? "selected" : ""}>⏳ Pendientes</option>
            <option value="IN_SESSION" ${statusFilter === "IN_SESSION" ? "selected" : ""}>🗣️ En sesión</option>
            <option value="ANSWERED" ${statusFilter === "ANSWERED" ? "selected" : ""}>✅ Contestadas</option>
            <option value="EXPIRED" ${statusFilter === "EXPIRED" ? "selected" : ""}>☑️ Expiradas</option>
          </select>
          <button type="submit" class="btn btn-primary btn-sm">🔍 Buscar</button>
        </form>

        <div class="questions-list mt-16">
          ${
            filtered.length === 0
              ? `<p class="muted">No se encontraron preguntas en el historial con ese filtro.</p>`
              : filtered
                  .map((q) => {
                    const b = Q_STATUS_BADGE[q.status] || Q_STATUS_BADGE.PENDING;
                    return `
                      <div class="question-item-col ${q.status === "ANSWERED" || q.status === "EXPIRED" ? "question-checked-card" : ""}">
                        <div class="activity-top-row">
                          <strong><span class="tag">${q.shortCode}</span> ${q.question}</strong>
                          <span class="badge ${b.cls}">${b.label}</span>
                        </div>
                        <small class="muted">
                          Creada el: <strong>${q.createdDate || ""}</strong>
                          ${q.answeredBy ? ` · Validada por: ${q.answeredBy}` : ""}
                        </small>
                        <div class="question-note-row">
                          <input type="text" class="verify-note" data-q-note="${q.id}" value="${q.answerNote || ""}" placeholder="Nota o respuesta..." />
                          <button type="button" class="btn btn-ghost btn-sm" data-save-q-note="${q.id}">💾 Guardar nota</button>
                          ${
                            isPsycho
                              ? q.status === "EXPIRED" || q.status === "ANSWERED"
                                ? `
                                  <button type="button" class="btn btn-primary btn-sm" data-set-q-status="${q.id}" data-status="PENDING">↩️ A Pendiente</button>
                                  <button type="button" class="btn btn-ghost btn-sm" data-set-q-status="${q.id}" data-status="IN_SESSION">🗣️ A En sesión</button>
                                `
                                : `<button type="button" class="btn btn-success btn-sm" data-set-q-status="${q.id}" data-status="ANSWERED">✅ Marcar contestada</button>`
                              : ""
                          }
                        </div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      </section>
    `;

    container.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.nav));
    });

    container.querySelector("#qh-search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      searchQuery = container.querySelector("#qh-search-input")?.value?.trim() || "";
      statusFilter = container.querySelector("#qh-status-filter")?.value || "ALL";
      loadAndRender();
    });

    container.querySelector("#qh-status-filter")?.addEventListener("change", (e) => {
      statusFilter = e.target.value;
      loadAndRender();
    });

    container.querySelectorAll("[data-save-q-note]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.saveQNote;
        const input = container.querySelector(`[data-q-note="${id}"]`);
        const r = await HttpService.request({
          endpoint: ENDPOINTS.QUESTIONS_UPDATE,
          pathParams: { id },
          body: { answerNote: input?.value || "" },
        });
        showToast(r.isCorrect ? "Nota guardada" : r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) loadAndRender();
      });
    });

    container.querySelectorAll("[data-set-q-status]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.QUESTIONS_UPDATE,
          pathParams: { id: btn.dataset.setQStatus },
          body: { status: btn.dataset.status },
        });
        showToast(r.isCorrect ? "Estado actualizado" : r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) loadAndRender();
      });
    });
  };

  await loadAndRender();
};

export { QuestionsHistoryPage };

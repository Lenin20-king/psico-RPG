import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const Q_STATUS_BADGE = {
  PENDING: { cls: "tag", label: "⏳ Pendiente" },
  IN_SESSION: { cls: "badge-level", label: "🗣️ En sesión" },
  ANSWERED: { cls: "badge-done", label: "✅ Contestada" },
  EXPIRED: { cls: "badge-danger", label: "☑️ Expirada (3+ días)" },
};

const renderSessionStatusTag = (s) => {
  if (s.rewardGranted || (s.patientAttended && s.psychologistAttended)) {
    return `<span class="badge badge-done">✅ Confirmada por ambos</span>`;
  }
  if (s.attended === false) return `<span class="badge badge-danger">❌ No asistió</span>`;
  if (s.patientAttended && !s.psychologistAttended) return `<span class="tag tag-file">⏳ Paciente ✅ · Falta Psicóloga</span>`;
  if (!s.patientAttended && s.psychologistAttended) return `<span class="tag tag-file">⏳ Psicóloga ✅ · Falta Paciente</span>`;
  return `<span class="tag">⏳ Programada</span>`;
};

const TherapyPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  let searchQuery = "";

  const loadAndRender = async () => {
    const requests = [
      HttpService.request({ endpoint: ENDPOINTS.SESSIONS_LIST }),
      HttpService.request({ endpoint: ENDPOINTS.QUESTIONS_LIST, query: searchQuery ? { search: searchQuery } : undefined }),
    ];
    if (isPsycho) requests.push(HttpService.request({ endpoint: ENDPOINTS.TOPICS_LIST }));

    const [sessRes, qRes, topicsRes] = await Promise.all(requests);
    const sessData = sessRes.isCorrect ? sessRes.data : { nextSession: null, sessions: [] };
    const qData = qRes.isCorrect ? qRes.data : { activeTop10: [], totalPendingCount: 0, history: [] };
    const topics = isPsycho && topicsRes?.isCorrect ? topicsRes.data : [];

    const next = sessData.nextSession;
    const alreadyConfirmedByMe = next ? (isPsycho ? next.psychologistAttended : next.patientAttended) : false;

    const myTurnToRespondReschedule =
      next &&
      ((isPsycho && next.rescheduleStatus === "PENDING_PSYCHOLOGIST") ||
        (!isPsycho && next.rescheduleStatus === "PENDING_PATIENT"));

    container.innerHTML = `
      <!-- Sección 1: Citas + Negociación de cambio de horario + Doble confirmación -->
      <section class="card">
        <h2>🗓️ Horario de cita y negociación de cambios</h2>
        <p class="muted">Tanto el paciente como la psicóloga deben presionar <strong>"Asistió"</strong> para otorgar puntos (+25 pts, +25 HP, +1 pelea).</p>

        ${
          next
            ? `
              <div class="next-session-box mt-12">
                <p><strong>Cita actual:</strong> ${next.sessionDate} a las <strong>${next.sessionTime}</strong> (${next.isWeekly ? `Semanal · ${DAYS[next.dayOfWeek]}` : "Puntual"})</p>
                <div class="tags-row">
                  <span class="tag ${next.patientAttended ? "badge-done" : ""}">Paciente: ${next.patientAttended ? "✅ Confirmó" : "⏳ Pendiente"}</span>
                  <span class="tag ${next.psychologistAttended ? "badge-done" : ""}">Psicóloga: ${next.psychologistAttended ? "✅ Confirmó" : "⏳ Pendiente"}</span>
                </div>

                ${
                  alreadyConfirmedByMe
                    ? `<span class="muted">✅ Ya confirmaste esta sesión. Esperando a la otra parte.</span>`
                    : `<button class="btn btn-success btn-sm" id="btn-mark-attended" data-id="${next.id}">
                         ${isPsycho ? "✅ Confirmar que asistió (Psicóloga)" : "✅ Sí asistí (Paciente)"}
                       </button>`
                }

                <!-- Cuadro de solicitud / negociación de cambio de horario -->
                ${
                  next.rescheduleStatus === "PENDING_PSYCHOLOGIST" || next.rescheduleStatus === "PENDING_PATIENT"
                    ? `
                      <div class="alert alert-warn reschedule-box">
                        <strong>
                          ${
                            next.rescheduleStatus === "PENDING_PSYCHOLOGIST"
                              ? "📩 El paciente pide cambio de sesión"
                              : "📩 La psicóloga propone un nuevo horario"
                          }
                        </strong>
                        <p>Fecha exacta propuesta: <strong>${next.proposedDate}</strong> · Hora: <strong>${next.proposedTime}</strong></p>
                        ${next.rescheduleNote ? `<p class="muted">Nota: "${next.rescheduleNote}"</p>` : ""}

                        ${
                          myTurnToRespondReschedule
                            ? `
                              <div class="reschedule-actions">
                                <button type="button" class="btn btn-success btn-sm" id="btn-accept-reschedule" data-id="${next.id}">✅ Aceptar horario</button>
                                <button type="button" class="btn btn-danger-ghost btn-sm" id="btn-deny-reschedule" data-id="${next.id}">❌ Denegar</button>
                              </div>
                              <form id="counter-reschedule-form" data-id="${next.id}" class="reschedule-inline-form">
                                <input type="date" name="proposedDate" value="${next.proposedDate}" required />
                                <input type="time" name="proposedTime" value="${next.proposedTime}" required />
                                <input type="text" name="note" placeholder="Proponer otro horario..." />
                                <button type="submit" class="btn btn-primary btn-sm">🔄 Proponer nuevo horario</button>
                              </form>
                            `
                            : `<p class="muted">⏳ Esperando respuesta de la otra parte...</p>`
                        }
                      </div>
                    `
                    : next.rescheduleStatus === "DENIED"
                      ? `<div class="alert alert-warn">❌ El cambio de horario anterior fue denegado. Puedes proponer otra fecha y hora abajo.</div>`
                      : ""
                }

                <form id="request-reschedule-form" data-id="${next.id}" class="reschedule-inline-form mt-12">
                  <span class="muted">Pedir cambio (fecha y hora exactas):</span>
                  <input type="date" name="proposedDate" value="${next.sessionDate}" required />
                  <input type="time" name="proposedTime" value="${next.sessionTime}" required />
                  <input type="text" name="note" placeholder="Motivo (opcional)" />
                  <button type="submit" class="btn btn-ghost btn-sm">🗓️ Solicitar cambio</button>
                </form>
              </div>
            `
            : `<p class="muted mt-12">No hay cita pendiente. Programa una abajo.</p>`
        }

        <details class="mt-12">
          <summary class="muted" style="cursor:pointer;">➕ Programar nueva cita / ver historial de citas (${sessData.sessions.length})</summary>
          <form id="schedule-form" class="form-stack mt-12">
            <label class="field-check"><input type="checkbox" name="isWeekly" checked /><span>Repetir cada semana</span></label>
            <div class="grid-2">
              <label class="field">
                <span>Día</span>
                <select name="dayOfWeek">
                  ${DAYS.map((d, idx) => `<option value="${idx}" ${idx === 3 ? "selected" : ""}>${d}</option>`).join("")}
                </select>
              </label>
              <label class="field">
                <span>Hora</span>
                <input type="time" name="sessionTime" value="17:00" required />
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Guardar cita</button>
          </form>
          <ul class="simple-list mt-12">
            ${sessData.sessions
              .slice(0, 6)
              .map((s) => `<li><span>${s.sessionDate} · ${s.sessionTime}</span>${renderSessionStatusTag(s)}</li>`)
              .join("")}
          </ul>
        </details>
      </section>

      <!-- Sección 2: Últimas 10 preguntas activas sin check (el historial completo está en su sección aparte arriba) -->
      <section class="card">
        <div class="section-header">
          <div>
            <h2>❓ Preguntas de la sesión (Últimas 10 sin check)</h2>
            <p class="muted">
              Mostrando <strong>${qData.activeTop10.length}</strong> de <strong>${qData.totalPendingCount}</strong> pendientes.
              A los 3 días pasan a <em>Expirada</em>. Solo la psicóloga puede marcarlas con check.
            </p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="/questions-history">📚 Ir a Historial de preguntas</button>
        </div>

        <form id="question-form" class="form-stack mt-12">
          <label class="field">
            <span>Nueva pregunta *</span>
            <input type="text" name="question" placeholder="Ej. ¿Cómo manejar mejor el estrés?" required minlength="3" />
          </label>
          <div class="grid-2">
            <label class="field">
              <span>Estado inicial</span>
              <select name="status">
                <option value="PENDING">⏳ Pendiente</option>
                <option value="IN_SESSION">🗣️ En sesión</option>
              </select>
            </label>
            <label class="field">
              <span>Nota / respuesta inicial (opcional)</span>
              <input type="text" name="answerNote" placeholder="Apunte..." />
            </label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">+ Agregar pregunta</button>
        </form>

        <div class="questions-list mt-16">
          ${
            qData.activeTop10.length === 0
              ? `<p class="muted">No hay preguntas activas sin check.</p>`
              : qData.activeTop10
                  .map((q) => {
                    const b = Q_STATUS_BADGE[q.status] || Q_STATUS_BADGE.PENDING;
                    return `
                      <div class="question-item-col">
                        <div class="activity-top-row">
                          <strong><span class="tag">${q.shortCode}</span> ${q.question}</strong>
                          <span class="badge ${b.cls}">${b.label}</span>
                        </div>
                        <small class="muted">Creada el ${q.createdDate || ""}</small>
                        <div class="question-note-row">
                          <input type="text" class="verify-note" data-q-note="${q.id}" value="${q.answerNote || ""}" placeholder="Agregar nota o respuesta..." />
                          <button type="button" class="btn btn-ghost btn-sm" data-save-q-note="${q.id}">💾 Nota</button>
                          ${
                            isPsycho
                              ? `<button type="button" class="btn btn-success btn-sm" data-set-q-status="${q.id}" data-status="ANSWERED">✅ Check</button>`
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

      ${
        isPsycho
          ? `
            <section class="card">
              <div class="section-header">
                <div>
                  <h2>🔒 Temas privados de consulta (Solo Psicóloga)</h2>
                  <p class="muted">El paciente no puede ver esta sección.</p>
                </div>
                <span class="badge tag-psycho">Privado</span>
              </div>
              <form id="topic-form" class="form-stack mt-12">
                <div class="grid-2">
                  <label class="field"><span>Tema *</span><input type="text" name="title" required minlength="2" /></label>
                  <label class="field"><span>Notas</span><input type="text" name="notes" /></label>
                </div>
                <div class="form-actions"><button type="submit" class="btn btn-primary btn-sm">+ Agregar tema</button></div>
              </form>
              <div class="questions-list mt-12">
                ${
                  topics.length === 0
                    ? `<p class="muted">Sin temas aún.</p>`
                    : topics
                        .map(
                          (t) => `
                          <div class="question-item ${t.status === "COVERED" ? "question-done" : ""}">
                            <div><strong>${t.title}</strong>${t.notes ? `<p class="muted">${t.notes}</p>` : ""}</div>
                            <div class="question-actions">
                              <button class="btn btn-ghost btn-sm" data-toggle-topic="${t.id}" data-next="${t.status === "PENDING" ? "COVERED" : "PENDING"}">
                                ${t.status === "PENDING" ? "Cubierto" : "Reabrir"}
                              </button>
                              <button class="btn btn-danger-ghost btn-sm" data-del-topic="${t.id}">🗑</button>
                            </div>
                          </div>
                        `,
                        )
                        .join("")
                }
              </div>
            </section>
          `
          : ""
      }
    `;

    bindEvents();
  };

  const bindEvents = () => {
    container.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.nav));
    });

    container.querySelector("#btn-mark-attended")?.addEventListener("click", async (e) => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_ATTEND,
        pathParams: { id: e.target.dataset.id },
        body: { attended: true },
      });
      showToast(r.message, r.isCorrect ? "success" : "error");
      if (r.isCorrect) loadAndRender();
    });

    container.querySelector("#request-reschedule-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_RESCHEDULE,
        pathParams: { id: e.target.dataset.id },
        body: {
          proposedDate: fd.get("proposedDate"),
          proposedTime: fd.get("proposedTime"),
          note: fd.get("note") || "",
        },
      });
      showToast(r.message, r.isCorrect ? "success" : "error");
      if (r.isCorrect) loadAndRender();
    });

    container.querySelector("#btn-accept-reschedule")?.addEventListener("click", async (e) => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_RESCHEDULE_RESPOND,
        pathParams: { id: e.target.dataset.id },
        body: { decision: "ACCEPT" },
      });
      showToast(r.message, r.isCorrect ? "success" : "error");
      if (r.isCorrect) loadAndRender();
    });

    container.querySelector("#btn-deny-reschedule")?.addEventListener("click", async (e) => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_RESCHEDULE_RESPOND,
        pathParams: { id: e.target.dataset.id },
        body: { decision: "DENY", note: "Horario no disponible" },
      });
      showToast(r.message, r.isCorrect ? "info" : "error");
      if (r.isCorrect) loadAndRender();
    });

    container.querySelector("#counter-reschedule-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_RESCHEDULE_RESPOND,
        pathParams: { id: e.target.dataset.id },
        body: {
          decision: "COUNTER",
          proposedDate: fd.get("proposedDate"),
          proposedTime: fd.get("proposedTime"),
          note: fd.get("note") || "",
        },
      });
      showToast(r.message, r.isCorrect ? "success" : "error");
      if (r.isCorrect) loadAndRender();
    });

    container.querySelector("#schedule-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await HttpService.request({
        endpoint: ENDPOINTS.SESSIONS_SCHEDULE,
        body: {
          isWeekly: fd.get("isWeekly") === "on",
          dayOfWeek: Number(fd.get("dayOfWeek")),
          sessionTime: fd.get("sessionTime"),
          modality: "ONLINE",
        },
      });
      if (r.isCorrect) {
        showToast("Cita guardada", "success");
        loadAndRender();
      }
    });

    container.querySelector("#question-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await HttpService.request({
        endpoint: ENDPOINTS.QUESTIONS_CREATE,
        body: {
          question: fd.get("question"),
          status: fd.get("status"),
          answerNote: fd.get("answerNote") || "",
        },
      });
      if (r.isCorrect) {
        showToast("Pregunta guardada", "success");
        loadAndRender();
      }
    });

    container.querySelector("#q-search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      searchQuery = container.querySelector("#q-search-input")?.value?.trim() || "";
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

    container.querySelector("#topic-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await HttpService.request({
        endpoint: ENDPOINTS.TOPICS_CREATE,
        body: { title: fd.get("title"), notes: fd.get("notes") },
      });
      if (r.isCorrect) loadAndRender();
    });

    container.querySelectorAll("[data-toggle-topic]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await HttpService.request({
          endpoint: ENDPOINTS.TOPICS_UPDATE,
          pathParams: { id: btn.dataset.toggleTopic },
          body: { status: btn.dataset.next },
        });
        loadAndRender();
      });
    });

    container.querySelectorAll("[data-del-topic]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await HttpService.request({
          endpoint: ENDPOINTS.TOPICS_DELETE,
          pathParams: { id: btn.dataset.delTopic },
        });
        loadAndRender();
      });
    });
  };

  await loadAndRender();
};

export { TherapyPage };

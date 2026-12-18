import { openActivityTimerModal } from "../components/activity-timer.component.js";
import { CompanionCard } from "../components/companion-card.component.js";
import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { API_BASE_URL } from "../constants/http.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";
import { compressFileIfImage } from "../utils/file-compress.js";

const RECURRENCE_LABEL = {
  NONE: "Un solo día",
  DAILY: "Todos los días",
  WEEKLY: "Semanal",
  EVERY_N_DAYS: "Cada varios días",
};

const isImageFile = (url) => /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(url || "");

const renderPsychologistRewardBox = (comp) => {
  if (!comp?.psychologistNote && !comp?.psychologistFileUrl) return "";
  return `
    <div class="psycho-reward-box">
      ${comp.psychologistNote ? `<p class="psycho-note">💬 Psicóloga: "${comp.psychologistNote}"</p>` : ""}
      ${
        comp.psychologistFileUrl
          ? isImageFile(comp.psychologistFileUrl)
            ? `<a href="${API_BASE_URL}${comp.psychologistFileUrl}" target="_blank" rel="noopener">
                 <img class="psycho-meme-img" src="${API_BASE_URL}${comp.psychologistFileUrl}" alt="${comp.psychologistFileName || "Recompensa"}" />
               </a>`
            : `<a class="btn btn-ghost btn-sm" href="${API_BASE_URL}${comp.psychologistFileUrl}" target="_blank" rel="noopener">🎁 ${comp.psychologistFileName || "Ver archivo"}</a>`
          : ""
      }
    </div>
  `;
};

const TodayPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();

  const [compRes, todayRes, sessRes] = await Promise.all([
    HttpService.request({ endpoint: ENDPOINTS.COMPANION_GET }),
    HttpService.request({ endpoint: ENDPOINTS.ACTIVITIES_TODAY }),
    HttpService.request({ endpoint: ENDPOINTS.SESSIONS_LIST }),
  ]);

  const companion = compRes.isCorrect ? compRes.data : null;
  const today = todayRes.isCorrect
    ? todayRes.data
    : { items: [], pendingApproval: [], totalCount: 0, completedCount: 0, allCompletedToday: false };
  const sessionsInfo = sessRes.isCorrect ? sessRes.data : { isReminderActive: false, nextSession: null };
  const todayISO = new Date().toISOString().slice(0, 10);

  // Armas de psicóloga elegibles según nivel actual del paciente
  const grantableWeapons = (companion?.weaponsCatalog || []).filter(
    (w) => w.source === "PSYCHOLOGIST" && w.canPsychologistGrant,
  );

  const pendingApproval = today.pendingApproval || [];

  container.innerHTML = `
    ${
      sessionsInfo.isReminderActive && sessionsInfo.nextSession
        ? `
          <section class="card reminder-banner">
            <div>
              <strong>🔔 Recordatorio de sesión</strong>
              <p>${sessionsInfo.reminderMessage}</p>
            </div>
            <button class="btn btn-primary btn-sm" data-nav="/therapy">Ver cita</button>
          </section>
        `
        : ""
    }

    ${CompanionCard({
      companion,
      isPsychologist: isPsycho,
      todayTotalCount: today.totalCount,
      allCompletedToday: today.allCompletedToday,
    })}

    ${
      !isPsycho && today.totalCount === 0
        ? `
          <section class="card alert alert-warn">
            <strong>📭 Tienes 0 actividades y no tienes batallas por realizar.</strong>
            <p class="mt-12">Pide actividades a tu psicóloga o propón actividades con el botón <strong>"+ Proponer actividad"</strong> para que tu psicóloga las apruebe y puedas comenzar.</p>
          </section>
        `
        : ""
    }

    ${
      pendingApproval.length > 0
        ? `
          <section class="card">
            <h3>⏳ Actividades propuestas pendientes de aprobación (${pendingApproval.length})</h3>
            <p class="muted">${isPsycho ? "Aprueba o rechaza las actividades propuestas por el paciente." : "Esperando a que tu psicóloga apruebe estas actividades."}</p>
            <div class="activities-list mt-12">
              ${pendingApproval
                .map(
                  (act) => `
                  <article class="card activity-card">
                    <div class="activity-main">
                      <strong>${act.name}</strong>
                      ${act.description ? `<p class="activity-desc">${act.description}</p>` : ""}
                      <small class="muted">Hora: ${act.scheduledTime}${act.durationMinutes ? ` · ⏱️ ${act.durationMinutes} min` : ""}</small>
                    </div>
                    <div class="activity-actions">
                      ${
                        isPsycho
                          ? `
                            <button class="btn btn-success btn-sm" data-approve-id="${act.id}" data-status="APPROVED">✅ Aprobar</button>
                            <button class="btn btn-danger-ghost btn-sm" data-approve-id="${act.id}" data-status="REJECTED">❌ Rechazar</button>
                          `
                          : `<span class="tag tag-file">⏳ Pendiente de psicóloga</span>`
                      }
                    </div>
                  </article>
                `,
                )
                .join("")}
            </div>
          </section>
        `
        : ""
    }

    <section class="section-header">
      <div>
        <h2>${isPsycho ? "Actividades aprobadas de hoy" : "Actividades de hoy"} (${today.completedCount}/${today.totalCount})</h2>
        <p class="muted">Fecha: ${today.date || todayISO} · Puntos hoy: +${today.todayPoints || 0} pts</p>
      </div>
      <button class="btn btn-primary" id="btn-toggle-new">
        ${isPsycho ? "+ Asignar actividad" : "+ Proponer actividad"}
      </button>
    </section>

    <section class="card hidden" id="new-activity-panel">
      <h3>${isPsycho ? "Asignar actividad aprobada al paciente" : "Proponer actividad (requiere aprobación de psicóloga)"}</h3>
      <form id="create-activity-form" class="form-stack">
        <div class="grid-2">
          <label class="field">
            <span>Nombre *</span>
            <input type="text" name="name" placeholder="Ej. Meditar 10 min" required minlength="2" />
          </label>
          <label class="field">
            <span>Hora programada</span>
            <input type="time" name="scheduledTime" value="09:00" required />
          </label>
        </div>

        <label class="field">
          <span>Descripción</span>
          <textarea name="description" rows="2" placeholder="Detalles o pasos a seguir..."></textarea>
        </label>

        <div class="grid-2">
          <label class="field">
            <span>Materiales (separados por coma)</span>
            <input type="text" name="materials" placeholder="Cuaderno, Pluma, Audífonos" />
          </label>
          <label class="field">
            <span>Día en que se dejó / Fecha</span>
            <input type="date" name="assignedDate" value="${todayISO}" required />
          </label>
        </div>

        <div class="grid-3">
          <label class="field">
            <span>⏱️ Duración (min, 0 = libre)</span>
            <input type="number" name="durationMinutes" min="0" max="180" value="0" />
          </label>
          <label class="field">
            <span>⏳ Espera previa (seg)</span>
            <input type="number" name="prepDelaySeconds" min="0" max="300" value="30" />
          </label>
          <label class="field">
            <span>¿Quién la marca completada?</span>
            <select name="completionMode">
              <option value="PATIENT">Paciente (o psicóloga)</option>
              <option value="PSYCHOLOGIST_ONLY">🔒 Solo la psicóloga</option>
            </select>
          </label>
        </div>

        <label class="field">
          <span>🎬 Link de video / meditación (YouTube o audio, opcional)</span>
          <input type="url" name="videoUrl" placeholder="https://www.youtube.com/watch?v=..." />
        </label>

        ${
          isPsycho
            ? `
              <label class="field">
                <span>🎁 Enviar arma junto con esta actividad (solo armas acordes al Nv. ${companion?.level || 1} del paciente)</span>
                <select name="rewardWeaponKey">
                  <option value="">— Sin arma adjunta —</option>
                  ${grantableWeapons
                    .map(
                      (w) =>
                        `<option value="${w.key}">${w.icon} ${w.name} (+${w.bonusAttack} ATK, +${w.bonusHp} HP · Req. Nv.${w.minLevel})</option>`,
                    )
                    .join("")}
                </select>
              </label>
            `
            : ""
        }

        <div class="grid-2">
          <label class="field-check">
            <input type="checkbox" name="isRecurring" id="chk-recurring" />
            <span>Es recurrente</span>
          </label>
          <label class="field-check">
            <input type="checkbox" name="requiresFile" />
            <span>Requiere subir archivo de evidencia</span>
          </label>
        </div>

        <div class="grid-2 hidden" id="recurrence-options">
          <label class="field">
            <span>Cada cuándo</span>
            <select name="recurrenceType" id="sel-recurrence">
              <option value="DAILY">Todos los días</option>
              <option value="WEEKLY">Días específicos de la semana</option>
              <option value="EVERY_N_DAYS">Cada N días</option>
            </select>
          </label>
          <label class="field hidden" id="interval-box">
            <span>Cada cuántos días</span>
            <input type="number" name="recurrenceInterval" min="1" value="2" />
          </label>
        </div>

        <div class="weekdays-picker hidden" id="weekdays-box">
          ${[
            [1, "Lun"], [2, "Mar"], [3, "Mié"], [4, "Jue"], [5, "Vie"], [6, "Sáb"], [0, "Dom"],
          ]
            .map(([d, lbl]) => `<label class="day-chip"><input type="checkbox" name="recurrenceDays" value="${d}" /><span>${lbl}</span></label>`)
            .join("")}
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-ghost" id="btn-cancel-new">Cancelar</button>
          <button type="submit" class="btn btn-primary">${isPsycho ? "Guardar actividad" : "Enviar a aprobación"}</button>
        </div>
      </form>
    </section>

    <section class="activities-list">
      ${
        today.items.length === 0
          ? `<div class="card empty-state"><p class="muted">No hay actividades aprobadas para hoy todavía.</p></div>`
          : today.items
              .map(
                (act) => `
                <article class="card activity-card ${act.completedToday ? "activity-done" : ""}">
                  <div class="activity-main">
                    <div class="activity-top-row">
                      <h3>${act.name}</h3>
                      <div class="tags-row">
                        <span class="tag">${act.scheduledTime}</span>
                        ${act.durationMinutes > 0 ? `<span class="tag tag-timer">⏱️ ${act.durationMinutes} min</span>` : ""}
                        ${act.videoUrl ? `<span class="tag tag-video">🎬 Video</span>` : ""}
                        <span class="tag ${act.isRecurring ? "tag-rec" : ""}">
                          ${act.isRecurring ? `🔁 ${RECURRENCE_LABEL[act.recurrenceType] || "Recurrente"}` : "📅 1 día"}
                        </span>
                        ${act.source === "PSYCHOLOGIST" ? `<span class="tag tag-psycho">🧠 Psicóloga</span>` : ""}
                        ${act.completionMode === "PSYCHOLOGIST_ONLY" ? `<span class="tag tag-file">🔒 Valida psicóloga</span>` : ""}
                        ${act.requiresFile ? `<span class="tag tag-file">📎 Archivo</span>` : `<span class="tag">☑️ Check</span>`}
                      </div>
                    </div>
                    ${act.description ? `<p class="activity-desc">${act.description}</p>` : ""}
                    <div class="activity-meta">
                      <span>Dejada el: <strong>${act.assignedDate}</strong></span>
                      ${act.materials?.length ? `<span>Materiales: <strong>${act.materials.join(", ")}</strong></span>` : ""}
                    </div>
                    ${act.completedToday ? renderPsychologistRewardBox(act.completion) : ""}
                  </div>

                  <div class="activity-actions">
                    ${
                      !act.completedToday
                        ? `<button type="button" class="btn btn-primary btn-sm" data-start-id="${act.id}">
                             ▶️ ${act.durationMinutes > 0 ? `Iniciar (${act.durationMinutes}m)` : act.videoUrl ? "Video / Timer" : "Timer"}
                           </button>`
                        : ""
                    }

                    ${
                      act.completedToday
                        ? `
                          <span class="badge badge-done">✅ +${act.completion.randomScore} pts</span>
                          ${
                            act.completion.fileUrl
                              ? `<a class="btn btn-ghost btn-sm" href="${API_BASE_URL}${act.completion.fileUrl}" target="_blank" rel="noopener">📎 Ver archivo</a>`
                              : ""
                          }
                        `
                        : isPsycho
                          ? `
                            <form class="complete-form" data-activity-id="${act.id}">
                              <input type="text" name="notes" class="verify-note" placeholder="Nota / felicitación..." />
                              <input type="file" name="file" accept="image/*,.pdf,.mp3,.mp4" class="file-input" title="Adjuntar meme o archivo" />
                              <button type="submit" class="btn btn-success btn-sm">✅ Completar (Psicóloga)</button>
                            </form>
                          `
                          : act.completionMode === "PSYCHOLOGIST_ONLY"
                            ? `<span class="tag tag-file">🔒 Solo la psicóloga marca completada</span>`
                            : `
                              <form class="complete-form" data-activity-id="${act.id}">
                                ${act.requiresFile ? `<input type="file" name="file" required class="file-input" />` : ""}
                                <button type="submit" class="btn btn-success btn-sm">
                                  ${act.requiresFile ? "📤 Subir y completar" : "✓ Completar"}
                                </button>
                              </form>
                            `
                    }
                    <button class="btn btn-danger-ghost btn-sm" data-delete-id="${act.id}" title="Eliminar">🗑</button>
                  </div>
                </article>
              `,
              )
              .join("")
      }
    </section>
  `;

  container.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.nav));
  });

  const itemsById = new Map(today.items.map((a) => [a.id, a]));
  container.querySelectorAll("[data-start-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = itemsById.get(btn.dataset.startId);
      if (act) openActivityTimerModal(act);
    });
  });

  // Aprobar / rechazar propuestas del paciente (solo psicóloga)
  container.querySelectorAll("[data-approve-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.ACTIVITIES_APPROVE,
        pathParams: { id: btn.dataset.approveId },
        body: { status: btn.dataset.status },
      });
      showToast(r.message, r.isCorrect ? "success" : "error");
      if (r.isCorrect) navigate("/", { replace: true });
    });
  });

  const panel = container.querySelector("#new-activity-panel");
  container.querySelector("#btn-toggle-new")?.addEventListener("click", () => panel.classList.toggle("hidden"));
  container.querySelector("#btn-cancel-new")?.addEventListener("click", () => panel.classList.add("hidden"));

  const chkRec = container.querySelector("#chk-recurring");
  const recOpts = container.querySelector("#recurrence-options");
  const selRec = container.querySelector("#sel-recurrence");
  const weekdaysBox = container.querySelector("#weekdays-box");
  const intervalBox = container.querySelector("#interval-box");

  const syncRecurrenceUI = () => {
    recOpts.classList.toggle("hidden", !chkRec.checked);
    weekdaysBox.classList.toggle("hidden", !chkRec.checked || selRec.value !== "WEEKLY");
    intervalBox.classList.toggle("hidden", !chkRec.checked || selRec.value !== "EVERY_N_DAYS");
  };
  chkRec?.addEventListener("change", syncRecurrenceUI);
  selRec?.addEventListener("change", syncRecurrenceUI);

  container.querySelector("#create-activity-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const materials = String(fd.get("materials") || "").split(",").map((s) => s.trim()).filter(Boolean);
    const recurrenceDays = fd.getAll("recurrenceDays").map(Number);

    const res = await HttpService.request({
      endpoint: ENDPOINTS.ACTIVITIES_CREATE,
      body: {
        name: fd.get("name"),
        description: fd.get("description"),
        materials,
        assignedDate: fd.get("assignedDate"),
        scheduledTime: fd.get("scheduledTime"),
        durationMinutes: Number(fd.get("durationMinutes") || 0),
        prepDelaySeconds: Number(fd.get("prepDelaySeconds") ?? 30),
        videoUrl: String(fd.get("videoUrl") || "").trim() || undefined,
        completionMode: fd.get("completionMode") || "PATIENT",
        rewardWeaponKey: String(fd.get("rewardWeaponKey") || "").trim() || undefined,
        isRecurring: fd.get("isRecurring") === "on",
        recurrenceType: fd.get("isRecurring") === "on" ? fd.get("recurrenceType") : "NONE",
        recurrenceDays,
        recurrenceInterval: Number(fd.get("recurrenceInterval") || 1),
        requiresFile: fd.get("requiresFile") === "on",
      },
    });

    if (!res.isCorrect) {
      showToast(res.message, "error");
      return;
    }
    showToast(res.message, "success");
    navigate("/", { replace: true });
  });

  container.querySelectorAll(".complete-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = form.dataset.activityId;
      const fd = new FormData();
      const notesVal = form.elements.notes?.value || "";
      if (notesVal) fd.append("notes", notesVal);

      const rawFile = form.elements.file?.files?.[0];
      if (rawFile) {
        const optimized = await compressFileIfImage(rawFile);
        fd.append("file", optimized);
      }

      const res = await HttpService.request({
        endpoint: ENDPOINTS.ACTIVITIES_COMPLETE,
        pathParams: { id },
        body: fd,
      });

      if (!res.isCorrect) {
        showToast(res.message, "error");
        return;
      }

      const pts = res.data.randomScore;
      const charges = res.data.battleChargesEarned || 0;
      const atkGain = res.data.reward?.microAtkGain || 0;
      const hpGain = res.data.reward?.microHpGain || 0;
      const statMsg = atkGain || hpGain ? ` · +${atkGain} ATK / +${hpGain} HP` : "";
      const chargeMsg = charges > 0 ? ` · 🎟️ +${charges} pelea${charges > 1 ? "s" : ""}!` : " · 0 peleas extra";
      showToast(`✅ ¡Completada! +${pts} pts${statMsg}${chargeMsg}`, "success");
      navigate("/", { replace: true });
    });
  });

  container.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const res = await HttpService.request({
        endpoint: ENDPOINTS.ACTIVITIES_DELETE,
        pathParams: { id: btn.dataset.deleteId },
      });
      if (res.isCorrect) {
        showToast("Actividad eliminada", "info");
        navigate("/", { replace: true });
      }
    });
  });
};

export { TodayPage };

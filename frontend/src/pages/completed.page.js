import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { API_BASE_URL } from "../constants/http.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";
import { compressFileIfImage } from "../utils/file-compress.js";

const STATUS_BADGE = {
  SELF_CHECKED: { cls: "tag", label: "Auto-completada" },
  APPROVED: { cls: "badge-done", label: "✅ Aprobada por psicóloga" },
  REJECTED: { cls: "badge-danger", label: "⚠️ Revisar con psicóloga" },
};

const isImageFile = (url) => /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(url || "");

const CompletedPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  const res = await HttpService.request({ endpoint: ENDPOINTS.ACTIVITIES_COMPLETED });
  const items = res.isCorrect ? res.data : [];

  container.innerHTML = `
    <section class="section-header">
      <div>
        <h2>Historial de tareas completadas (${items.length})</h2>
        <p class="muted">Registro permanente con puntaje aleatorio (0-10), evidencias, notas y memes de la psicóloga.</p>
      </div>
    </section>

    <section class="activities-list">
      ${
        items.length === 0
          ? `<div class="card empty-state"><p class="muted">Aún no hay tareas completadas.</p></div>`
          : items
              .map((item) => {
                const badge = STATUS_BADGE[item.verificationStatus] || STATUS_BADGE.SELF_CHECKED;
                return `
                  <article class="card activity-card">
                    <div class="activity-main">
                      <div class="activity-top-row">
                        <h3>${item.activityName}</h3>
                        <div class="tags-row">
                          <span class="badge badge-done">⭐ ${item.randomScore} / 10 pts</span>
                          <span class="tag">${item.completedDate}</span>
                          <span class="badge ${badge.cls}">${badge.label}</span>
                        </div>
                      </div>
                      ${item.activityDescription ? `<p class="activity-desc">${item.activityDescription}</p>` : ""}
                      ${
                        item.fileUrl
                          ? `<a class="btn btn-ghost btn-sm" href="${API_BASE_URL}${item.fileUrl}" target="_blank" rel="noopener">📎 Evidencia: ${item.fileName || "Ver archivo"}</a>`
                          : ""
                      }
                      ${
                        item.psychologistNote || item.psychologistFileUrl
                          ? `
                            <div class="psycho-reward-box">
                              ${item.psychologistNote ? `<p class="psycho-note">💬 Psicóloga: "${item.psychologistNote}"</p>` : ""}
                              ${
                                item.psychologistFileUrl
                                  ? isImageFile(item.psychologistFileUrl)
                                    ? `<a href="${API_BASE_URL}${item.psychologistFileUrl}" target="_blank" rel="noopener">
                                         <img class="psycho-meme-img" src="${API_BASE_URL}${item.psychologistFileUrl}" alt="${item.psychologistFileName || "Meme o recompensa"}" />
                                       </a>`
                                    : `<a class="btn btn-ghost btn-sm" href="${API_BASE_URL}${item.psychologistFileUrl}" target="_blank" rel="noopener">🎁 ${item.psychologistFileName || "Ver archivo de psicóloga"}</a>`
                                  : ""
                              }
                            </div>
                          `
                          : ""
                      }
                    </div>
                    ${
                      isPsycho
                        ? `
                          <div class="verify-box">
                            <input type="text" class="verify-note" data-note-id="${item.id}" placeholder="Nota / mensaje motivacional..." value="${item.psychologistNote || ""}" />
                            <input type="file" class="file-input" data-file-id="${item.id}" accept="image/*,.pdf,.mp3,.mp4" title="Adjuntar meme o archivo" />
                            <div class="verify-btns">
                              <button class="btn btn-success btn-sm" data-verify-id="${item.id}" data-status="APPROVED">✅ Aprobar y enviar</button>
                              <button class="btn btn-danger-ghost btn-sm" data-verify-id="${item.id}" data-status="REJECTED">Revisar</button>
                            </div>
                          </div>
                        `
                        : ""
                    }
                  </article>
                `;
              })
              .join("")
      }
    </section>
  `;

  container.querySelectorAll("[data-verify-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.verifyId;
      const status = btn.dataset.status;
      const noteInput = container.querySelector(`[data-note-id="${id}"]`);
      const fileInput = container.querySelector(`[data-file-id="${id}"]`);

      const fd = new FormData();
      fd.append("status", status);
      fd.append("psychologistNote", noteInput?.value || "");
      if (fileInput?.files?.[0]) {
        const optimized = await compressFileIfImage(fileInput.files[0]);
        fd.append("file", optimized);
      }

      const vRes = await HttpService.request({
        endpoint: ENDPOINTS.ACTIVITIES_VERIFY,
        pathParams: { id },
        body: fd,
      });
      if (vRes.isCorrect) {
        showToast("Validación y respuesta guardadas", "success");
        navigate("/completed", { replace: true });
      } else {
        showToast(vRes.message, "error");
      }
    });
  });
};

export { CompletedPage };

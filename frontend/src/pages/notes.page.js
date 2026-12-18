import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { API_BASE_URL } from "../constants/http.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";
import { compressFileIfImage } from "../utils/file-compress.js";

const isImageFile = (url) => /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(url || "");

const renderNoteCard = (n, canDelete = true) => `
  <article class="card note-card">
    <div class="activity-top-row">
      <strong>${n.title || "Nota"}</strong>
      <div class="tags-row">
        <span class="tag">👤 ${n.patientNameSnapshot || "Paciente"}</span>
        <span class="tag">📅 ${n.noteDate} · 🕒 ${n.noteTime}</span>
        <span class="badge ${n.visibility === "PSYCHOLOGIST_PRIVATE" ? "tag-psycho" : "badge-level"}">
          ${n.visibility === "PSYCHOLOGIST_PRIVATE" ? "🔒 Privada Psicóloga" : "🤝 Compartida"}
        </span>
      </div>
    </div>
    <p class="note-content">${n.content}</p>
    ${
      n.fileUrl
        ? isImageFile(n.fileUrl)
          ? `<a href="${API_BASE_URL}${n.fileUrl}" target="_blank" rel="noopener">
               <img class="psycho-meme-img" src="${API_BASE_URL}${n.fileUrl}" alt="${n.fileName || "Archivo adjunto"}" />
             </a>`
          : `<a class="btn btn-ghost btn-sm" href="${API_BASE_URL}${n.fileUrl}" target="_blank" rel="noopener">📎 ${n.fileName || "Ver archivo"}</a>`
        : ""
    }
    ${canDelete ? `<div class="form-actions"><button class="btn btn-danger-ghost btn-sm" data-del-note="${n.id}">🗑 Eliminar</button></div>` : ""}
  </article>
`;

const NotesPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  const res = await HttpService.request({ endpoint: ENDPOINTS.NOTES_LIST });
  if (!res.isCorrect) {
    container.innerHTML = `<div class="card"><p>${res.message}</p></div>`;
    return;
  }

  const { shared = [], privateNotes = [], storage } = res.data;
  const now = new Date();
  const todayISO = now.toISOString().slice(0, 10);
  const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  container.innerHTML = `
    <section class="card">
      <div class="section-header">
        <div>
          <h2>📝 Notas</h2>
          <p class="muted">Guarda notas compartidas entre paciente y psicóloga${isPsycho ? " y notas privadas exclusivas de psicóloga con archivos." : "."}</p>
        </div>
        ${
          storage
            ? `<span class="tag">💾 Espacio: ${storage.usedMb} MB / ${storage.maxGb} GB (${storage.usedPct}%)</span>`
            : ""
        }
      </div>

      <form id="note-form" class="form-stack mt-12">
        <div class="grid-3">
          <label class="field">
            <span>Título (opcional)</span>
            <input type="text" name="title" placeholder="Ej. Avance semanal" />
          </label>
          <label class="field">
            <span>Fecha</span>
            <input type="date" name="noteDate" value="${todayISO}" required />
          </label>
          <label class="field">
            <span>Horario</span>
            <input type="time" name="noteTime" value="${nowTime}" required />
          </label>
        </div>

        <label class="field">
          <span>Descripción / Nota *</span>
          <textarea name="content" rows="3" placeholder="Escribe libremente la nota..." required minlength="2"></textarea>
        </label>

        <div class="grid-2">
          ${
            isPsycho
              ? `
                <label class="field">
                  <span>Visibilidad</span>
                  <select name="visibility">
                    <option value="SHARED">🤝 Compartida (paciente y psicóloga)</option>
                    <option value="PSYCHOLOGIST_PRIVATE">🔒 Privada (solo psicóloga)</option>
                  </select>
                </label>
              `
              : `<input type="hidden" name="visibility" value="SHARED" />`
          }
          <label class="field">
            <span>Archivo adjunto opcional (las imágenes se comprimen automáticamente)</span>
            <input type="file" name="file" accept="image/*,.pdf,.mp3,.mp4,.doc,.docx" class="file-input" />
          </label>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary">💾 Guardar nota</button>
        </div>
      </form>
    </section>

    <section class="${isPsycho ? "grid-2-desktop" : ""}">
      <div class="card">
        <h3>🤝 Notas compartidas (${shared.length})</h3>
        <div class="activities-list mt-12">
          ${shared.length === 0 ? `<p class="muted">Aún no hay notas compartidas.</p>` : shared.map((n) => renderNoteCard(n)).join("")}
        </div>
      </div>

      ${
        isPsycho
          ? `
            <div class="card">
              <h3>🔒 Notas privadas (Solo Psicóloga · ${privateNotes.length})</h3>
              <p class="muted">Solo tú puedes ver estas notas y sus archivos adjuntos.</p>
              <div class="activities-list mt-12">
                ${
                  privateNotes.length === 0
                    ? `<p class="muted">Aún no hay notas privadas.</p>`
                    : privateNotes.map((n) => renderNoteCard(n)).join("")
                }
              </div>
            </div>
          `
          : ""
      }
    </section>
  `;

  container.querySelector("#note-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const fd = new FormData();
    fd.append("title", form.elements.title.value || "");
    fd.append("content", form.elements.content.value || "");
    fd.append("noteDate", form.elements.noteDate.value || todayISO);
    fd.append("noteTime", form.elements.noteTime.value || nowTime);
    fd.append("visibility", form.elements.visibility.value || "SHARED");

    const rawFile = form.elements.file?.files?.[0];
    if (rawFile) {
      const optimized = await compressFileIfImage(rawFile);
      fd.append("file", optimized);
    }

    const r = await HttpService.request({ endpoint: ENDPOINTS.NOTES_CREATE, body: fd });
    if (r.isCorrect) {
      showToast("Nota guardada correctamente", "success");
      navigate("/notes", { replace: true });
    } else {
      showToast(r.message, "error");
    }
  });

  container.querySelectorAll("[data-del-note]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.NOTES_DELETE,
        pathParams: { id: btn.dataset.delNote },
      });
      if (r.isCorrect) {
        showToast("Nota eliminada", "info");
        navigate("/notes", { replace: true });
      }
    });
  });
};

export { NotesPage };

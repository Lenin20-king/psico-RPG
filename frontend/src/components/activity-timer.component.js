import { SessionManagerService } from "../services/session-manager.service.js";
import { showToast } from "./toast.component.js";

const extractYouTubeId = (rawUrl) => {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => ["embed", "shorts", "live"].includes(p));
      if (idx >= 0 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    return null;
  }
  return null;
};

const formatClock = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const playSoftChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.65);
    });
  } catch {
    // Silencioso si el navegador bloquea AudioContext
  }
};

const openActivityTimerModal = (activity) => {
  const existing = document.getElementById("activity-timer-modal");
  if (existing) existing.remove();

  const user = SessionManagerService.getUser();
  const ytKey = `routine_yt_account_${user?.username || "guest"}`;
  const ytConnected = localStorage.getItem(ytKey) === "1";

  let durationMinutes = Number(activity.durationMinutes || 10);
  let prepDelaySeconds = Number(activity.prepDelaySeconds ?? 30);
  let videoUrl = activity.videoUrl || "";

  let phase = "IDLE"; // IDLE | PREP | RUNNING | PAUSED | DONE
  let remainingPrep = prepDelaySeconds;
  let remainingMain = durationMinutes * 60;
  let totalMainSeconds = durationMinutes * 60;
  let intervalId = null;

  const overlay = document.createElement("div");
  overlay.id = "activity-timer-modal";
  overlay.className = "modal-overlay";

  const pauseEmbeddedMedia = () => {
    const iframe = overlay.querySelector("#yt-player-iframe");
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
        "*",
      );
    }
    overlay.querySelectorAll("video, audio").forEach((m) => {
      try {
        m.pause();
      } catch {
        // ignore
      }
    });
  };

  const cleanup = () => {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    pauseEmbeddedMedia();
    overlay.remove();
  };

  const renderVideoArea = () => {
    const area = overlay.querySelector("#timer-video-area");
    if (!area) return;

    if (!videoUrl.trim()) {
      area.innerHTML = `<p class="muted" style="font-size:0.84rem;">Sin video cargado. Si es meditación o guía, pega arriba un link de YouTube o audio.</p>`;
      return;
    }

    const ytId = extractYouTubeId(videoUrl);
    if (ytId) {
      // Dominio estándar www.youtube.com (NO nocookie) para usar la sesión del usuario
      // en su navegador (si tiene YouTube Premium, reproduce sin anuncios automáticamente).
      const origin = encodeURIComponent(window.location.origin);
      const embedSrc = `https://www.youtube.com/embed/${ytId}?enablejsapi=1&rel=0&modestbranding=1&origin=${origin}`;
      area.innerHTML = `
        <div class="yt-account-bar">
          <span class="muted">
            ${
              ytConnected
                ? `✅ Sesión de YouTube vinculada para <strong>${user?.username || "este usuario"}</strong> (usa tu cuenta del navegador para evitar anuncios si tienes Premium).`
                : `🎬 Usa tu propia cuenta de YouTube en este navegador para escuchar sin anuncios si tienes Premium.`
            }
          </span>
          <div class="yt-account-actions">
            <button type="button" class="btn btn-sm btn-ghost" id="btn-connect-yt">
              ${ytConnected ? "🔄 Cambiar cuenta YT" : "👤 Conectar cuenta YouTube"}
            </button>
            <a class="btn btn-sm btn-ghost" href="${videoUrl}" target="_blank" rel="noopener">↗ Abrir en YouTube</a>
          </div>
        </div>
        <div class="video-frame-wrap">
          <iframe
            id="yt-player-iframe"
            src="${embedSrc}"
            title="${activity.name}"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      `;

      area.querySelector("#btn-connect-yt")?.addEventListener("click", () => {
        localStorage.setItem(ytKey, "1");
        window.open("https://accounts.google.com/ServiceLogin?service=youtube", "_blank", "noopener");
        showToast("Inicia sesión en YouTube en la pestaña abierta y luego recarga el video aquí.", "info");
        renderVideoArea();
      });
      return;
    }

    const isAudio = /\.(mp3|m4a|wav|ogg)(\?.*)?$/i.test(videoUrl);
    const isVideo = /\.(mp4|webm|mov)(\?.*)?$/i.test(videoUrl);
    if (isAudio) {
      area.innerHTML = `<audio controls class="media-native" src="${videoUrl}"></audio>`;
    } else if (isVideo) {
      area.innerHTML = `<video controls class="media-native" src="${videoUrl}"></video>`;
    } else {
      area.innerHTML = `
        <div class="alert alert-warn">
          Enlace externo: <a href="${videoUrl}" target="_blank" rel="noopener" style="color:#fde68a;text-decoration:underline;">Abrir recurso</a>
        </div>
      `;
    }
  };

  const updateTimerUi = () => {
    const phaseBadge = overlay.querySelector("#timer-phase-badge");
    const clockEl = overlay.querySelector("#timer-clock");
    const progressEl = overlay.querySelector("#timer-progress-bar");
    const controlsEl = overlay.querySelector("#timer-controls");
    const configRow = overlay.querySelector("#timer-config-row");

    if (!clockEl || !phaseBadge || !progressEl || !controlsEl) return;

    if (configRow) {
      configRow.classList.toggle("hidden", phase !== "IDLE");
    }

    if (phase === "IDLE") {
      phaseBadge.textContent = "Listo para iniciar";
      phaseBadge.className = "tag";
      clockEl.textContent = formatClock(durationMinutes * 60);
      progressEl.style.width = "0%";
      controlsEl.innerHTML = `
        <button type="button" class="btn btn-primary btn-block" id="btn-timer-start">
          ▶️ Iniciar (${prepDelaySeconds > 0 ? `${prepDelaySeconds}s de espera + ` : ""}${durationMinutes} min)
        </button>
      `;
    } else if (phase === "PREP") {
      phaseBadge.textContent = `⏳ Tiempo de espera: dale play al video y acomódate`;
      phaseBadge.className = "badge tag-file";
      clockEl.textContent = formatClock(remainingPrep);
      const pct = prepDelaySeconds > 0 ? Math.round(((prepDelaySeconds - remainingPrep) / prepDelaySeconds) * 100) : 100;
      progressEl.style.width = `${pct}%`;
      controlsEl.innerHTML = `
        <button type="button" class="btn btn-success" id="btn-skip-prep">⏭ Ya estoy listo, iniciar ahora</button>
        <button type="button" class="btn btn-ghost" id="btn-timer-reset">🔄 Reiniciar</button>
      `;
    } else if (phase === "RUNNING") {
      phaseBadge.textContent = "🧘 Actividad en curso";
      phaseBadge.className = "badge badge-done";
      clockEl.textContent = formatClock(remainingMain);
      const pct = totalMainSeconds > 0 ? Math.round(((totalMainSeconds - remainingMain) / totalMainSeconds) * 100) : 100;
      progressEl.style.width = `${pct}%`;
      controlsEl.innerHTML = `
        <button type="button" class="btn btn-ghost" id="btn-timer-pause">⏸ Pausar</button>
        <button type="button" class="btn btn-danger-ghost" id="btn-timer-reset">🔄 Reiniciar</button>
      `;
    } else if (phase === "PAUSED") {
      phaseBadge.textContent = "⏸ En pausa";
      phaseBadge.className = "tag";
      clockEl.textContent = formatClock(remainingMain);
      controlsEl.innerHTML = `
        <button type="button" class="btn btn-primary" id="btn-timer-resume">▶ Reanudar</button>
        <button type="button" class="btn btn-danger-ghost" id="btn-timer-reset">🔄 Reiniciar</button>
      `;
    } else if (phase === "DONE") {
      phaseBadge.textContent = "✅ ¡Tiempo completado! Video pausado automáticamente";
      phaseBadge.className = "badge badge-done";
      clockEl.textContent = "00:00";
      progressEl.style.width = "100%";
      controlsEl.innerHTML = `
        <button type="button" class="btn btn-success" id="btn-timer-done">✅ Listo, cerrar temporizador</button>
        <button type="button" class="btn btn-ghost" id="btn-timer-reset">🔄 Repetir</button>
      `;
    }

    bindTimerControls();
  };

  const startTicking = () => {
    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(() => {
      if (!overlay.isConnected) {
        clearInterval(intervalId);
        return;
      }
      if (phase === "PREP") {
        remainingPrep -= 1;
        if (remainingPrep <= 0) {
          phase = "RUNNING";
          showToast("⏱️ ¡Comenzó el temporizador principal!", "info");
        }
        updateTimerUi();
      } else if (phase === "RUNNING") {
        remainingMain -= 1;
        if (remainingMain <= 0) {
          remainingMain = 0;
          phase = "DONE";
          clearInterval(intervalId);
          intervalId = null;
          pauseEmbeddedMedia();
          playSoftChime();
          showToast("🔔 ¡Tiempo terminado! Pausamos el video automáticamente.", "success");
        }
        updateTimerUi();
      }
    }, 1000);
  };

  const bindTimerControls = () => {
    overlay.querySelector("#btn-timer-start")?.addEventListener("click", () => {
      const minInput = overlay.querySelector("#input-timer-mins");
      const prepInput = overlay.querySelector("#input-timer-prep");
      durationMinutes = Math.max(1, Number(minInput?.value || 10));
      prepDelaySeconds = Math.max(0, Number(prepInput?.value ?? 30));
      totalMainSeconds = durationMinutes * 60;
      remainingMain = totalMainSeconds;
      remainingPrep = prepDelaySeconds;
      phase = prepDelaySeconds > 0 ? "PREP" : "RUNNING";
      updateTimerUi();
      startTicking();
    });

    overlay.querySelector("#btn-skip-prep")?.addEventListener("click", () => {
      remainingPrep = 0;
      phase = "RUNNING";
      updateTimerUi();
    });

    overlay.querySelector("#btn-timer-pause")?.addEventListener("click", () => {
      phase = "PAUSED";
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      updateTimerUi();
    });

    overlay.querySelector("#btn-timer-resume")?.addEventListener("click", () => {
      phase = "RUNNING";
      updateTimerUi();
      startTicking();
    });

    overlay.querySelector("#btn-timer-reset")?.addEventListener("click", () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      phase = "IDLE";
      remainingPrep = prepDelaySeconds;
      remainingMain = durationMinutes * 60;
      updateTimerUi();
    });

    overlay.querySelector("#btn-timer-done")?.addEventListener("click", cleanup);
  };

  overlay.innerHTML = `
    <div class="modal-card card">
      <div class="modal-header">
        <div>
          <h3>⏱️ ${activity.name}</h3>
          ${activity.description ? `<p class="muted">${activity.description}</p>` : ""}
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-close-modal">✕</button>
      </div>

      <div class="timer-display-box">
        <span id="timer-phase-badge" class="tag">Listo para iniciar</span>
        <div class="timer-clock" id="timer-clock">${formatClock(durationMinutes * 60)}</div>
        <div class="bar-track">
          <div class="bar-fill bar-xp" id="timer-progress-bar" style="width:0%"></div>
        </div>
      </div>

      <div class="grid-2" id="timer-config-row">
        <label class="field">
          <span>Duración (minutos)</span>
          <input type="number" id="input-timer-mins" min="1" max="180" value="${durationMinutes}" />
        </label>
        <label class="field">
          <span>Tiempo de espera previo (seg)</span>
          <input type="number" id="input-timer-prep" min="0" max="300" value="${prepDelaySeconds}" />
        </label>
      </div>

      <div class="timer-controls-row" id="timer-controls"></div>

      <hr class="divider" />

      <div class="video-url-row">
        <input
          type="url"
          id="input-timer-video"
          placeholder="Pega aquí link de YouTube / meditación..."
          value="${videoUrl}"
        />
        <button type="button" class="btn btn-ghost btn-sm" id="btn-load-video">🎬 Cargar video</button>
      </div>

      <div id="timer-video-area" class="timer-video-area"></div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector("#btn-close-modal")?.addEventListener("click", cleanup);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cleanup();
  });
  overlay.querySelector("#btn-load-video")?.addEventListener("click", () => {
    videoUrl = overlay.querySelector("#input-timer-video")?.value?.trim() || "";
    renderVideoArea();
  });

  renderVideoArea();
  updateTimerUi();
};

export { openActivityTimerModal };

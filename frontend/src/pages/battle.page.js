import { CompanionCard } from "../components/companion-card.component.js";
import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const SPECIES_EMOJI = {
  FOX: { BABY: "🦊", YOUNG: "🦊", ADULT: "🦊", GUARDIAN: "🔥🦊", MASTER: "✨🦊", LEGEND: "👑🦊" },
  WOLF: { BABY: "🐺", YOUNG: "🐺", ADULT: "🐺", GUARDIAN: "⚡🐺", MASTER: "✨🐺", LEGEND: "👑🐺" },
  OWL: { BABY: "🦉", YOUNG: "🦉", ADULT: "🦉", GUARDIAN: "🌙🦉", MASTER: "✨🦉", LEGEND: "👑🦉" },
  DRAGON: { BABY: "🥚", YOUNG: "🦎", ADULT: "🐉", GUARDIAN: "🔥🐉", MASTER: "✨🐉", LEGEND: "👑🐉" },
  PANDA: { BABY: "🐼", YOUNG: "🐼", ADULT: "🐼", GUARDIAN: "☯️🐼", MASTER: "✨🐼", LEGEND: "👑🐼" },
  PANTHER: { BABY: "🐱", YOUNG: "🐈‍⬛", ADULT: "🐈‍⬛", GUARDIAN: "⚡🐈‍⬛", MASTER: "✨🐈‍⬛", LEGEND: "👑🐈‍⬛" },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getHpBarClass = (pct) => {
  if (pct <= 25) return "bar-hp-low";
  if (pct <= 55) return "bar-hp-mid";
  return "bar-hp-high";
};

const BattlePage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  const res = await HttpService.request({ endpoint: ENDPOINTS.BATTLE_STATUS });
  if (!res.isCorrect) {
    container.innerHTML = `<div class="card"><p>${res.message}</p></div>`;
    return;
  }

  const st = res.data;
  const companion = st.companion;
  const boss = st.boss;

  if (!companion || !boss) {
    container.innerHTML = `
      <div class="card">
        <h2>⚔️ Arena de Batalla</h2>
        <p class="muted">Configura primero tu compañero animal para entrar a la arena.</p>
      </div>
    `;
    return;
  }

  const companionSprite = SPECIES_EMOJI[companion.species]?.[companion.stage] || "🦊";
  const activePowers = Array.isArray(companion.equippedPowers) ? companion.equippedPowers : [];
  const allPowers = Array.isArray(companion.allPowers) ? companion.allPowers : [];

  let selectedPowerIds = [...(companion.equippedPowerIds || [])];
  let mode = !isPsycho && st.canFight ? "official" : "practice";

  const createBattleState = (battleMode) => {
    const maxPlayerHp = Math.max(companion.maxHp || 100, companion.hp || 100);
    const startPlayerHp = battleMode === "official" ? Math.max(25, companion.hp) : maxPlayerHp;
    return {
      mode: battleMode,
      boss,
      round: 1,
      playerHp: startPlayerHp,
      playerMaxHp: maxPlayerHp,
      bossHp: boss.maxHp,
      bossMaxHp: boss.maxHp,
      energy: 40,
      shieldPct: 0,
      bossStunned: false,
      busy: false,
      finished: false,
      autoPlay: false,
      winner: null,
      logs: [
        battleMode === "official"
          ? `⚔️ ¡Batalla oficial contra ${boss.name} (HP ${boss.maxHp}, ATK ${boss.minAtk}-${boss.maxAtk})! Si ganas subes a Nivel ${companion.level + 1}.`
          : `🎮 Modo simulación: entrena tus poderes contra ${boss.name} sin gastar peleas disponibles.`,
      ],
    };
  };

  let state = createBattleState(mode);

  const renderPage = () => {
    const pHpPct = Math.max(0, Math.round((state.playerHp / state.playerMaxHp) * 100));
    const bHpPct = Math.max(0, Math.round((state.bossHp / state.bossMaxHp) * 100));

    container.innerHTML = `
      ${CompanionCard({ companion, isPsychologist: isPsycho })}

      <section class="card battle-arena">
        <div class="battle-header">
          <div>
            <h2>⚔️ Arena de Batalla Interactiva</h2>
            <p class="muted">
              ${
                state.mode === "official"
                  ? `Batalla oficial · Peleas disponibles: <strong>${st.battleCharges}</strong> · Derrota al jefe para subir a Nv.${companion.level + 1}`
                  : `Simulación interactiva · Prueba tus poderes sin gastar peleas disponibles`
              }
            </p>
          </div>
          <div class="battle-mode-pills">
            ${
              !isPsycho && st.canFight
                ? `<button class="btn btn-sm ${state.mode === "official" ? "btn-battle" : "btn-ghost"}" id="btn-mode-official">🏆 Oficial (${st.battleCharges})</button>`
                : ""
            }
            <button class="btn btn-sm ${state.mode === "practice" ? "btn-primary" : "btn-ghost"}" id="btn-mode-practice">🎮 Simulación</button>
            <button class="btn btn-sm btn-ghost" id="btn-reset-sim">🔄 Reiniciar</button>
          </div>
        </div>

        ${
          !isPsycho && !st.canFight
            ? `
              <div class="alert alert-warn battle-lock-row">
                <span>
                  ${
                    st.lockReason === "NO_ACTIVITIES"
                      ? "🔒 Necesitas tener actividades aprobadas para comenzar la batalla. Pide actividades a tu psicóloga o propón actividades para que las apruebe."
                      : st.lockReason === "ACTIVITIES_INCOMPLETE"
                        ? `🔒 Completa todas tus actividades de hoy (${st.completedCount}/${st.totalCount}) para comenzar la batalla oficial.`
                        : "🎟️ No tienes batallas por realizar en este momento (0 disponibles). Completa actividades o confirma tu sesión para ganar más peleas."
                  }
                </span>
                <button class="btn btn-sm btn-primary" data-nav="/">Ir a hoy</button>
              </div>
            `
            : ""
        }

        <!-- Escenario visual animado 2D -->
        <div class="battle-stage" id="battle-stage" style="--boss-aura:${boss.aura}">
          <div class="stage-round-badge" id="stage-round">Turno ${state.round}</div>
          <div class="battle-projectile" id="battle-projectile" aria-hidden="true"></div>

          <div class="fighters-row">
            <!-- Compañero del usuario -->
            <div class="fighter-col fighter-player" id="fighter-player">
              <div class="fighter-hud">
                <div class="fighter-name-row">
                  <strong>${companion.name}</strong>
                  <span class="badge badge-level">Nv.${companion.level}</span>
                </div>
                <div class="bar-label">
                  <span>❤️ HP</span>
                  <span id="player-hp-text">${state.playerHp} / ${state.playerMaxHp}</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill ${getHpBarClass(pHpPct)}" id="player-hp-bar" style="width:${pHpPct}%"></div>
                </div>
                <div class="bar-label energy-label">
                  <span>⚡ Energía</span>
                  <span id="player-energy-text">${state.energy}%</span>
                </div>
                <div class="bar-track bar-track-sm">
                  <div class="bar-fill bar-energy ${state.energy >= 80 ? "energy-ready" : ""}" id="player-energy-bar" style="width:${state.energy}%"></div>
                </div>
              </div>

              <div class="sprite-zone">
                <div class="floating-fx" id="player-fx"></div>
                <div class="shield-aura ${state.shieldPct > 0 ? "shield-active" : ""}" id="player-shield">🛡️</div>
                <div class="fighter-sprite sprite-player" id="sprite-player">${companionSprite}</div>
                <div class="sprite-shadow"></div>
              </div>
            </div>

            <div class="vs-divider">VS</div>

            <!-- Jefe aleatorio actual -->
            <div class="fighter-col fighter-boss" id="fighter-boss">
              <div class="fighter-hud">
                <div class="fighter-name-row">
                  <strong>${boss.name}</strong>
                  <span class="badge badge-danger">Jefe Nv.${boss.level}</span>
                </div>
                <div class="bar-label">
                  <span>💀 HP</span>
                  <span id="boss-hp-text">${state.bossHp} / ${state.bossMaxHp}</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill bar-boss-hp" id="boss-hp-bar" style="width:${bHpPct}%"></div>
                </div>
                <div class="boss-intent muted">ATK ${boss.minAtk}–${boss.maxAtk} · Crit ${boss.critPct}% · ${boss.attackName}</div>
              </div>

              <div class="sprite-zone">
                <div class="floating-fx" id="boss-fx"></div>
                <div class="fighter-sprite sprite-boss" id="sprite-boss">${boss.sprite}</div>
                <div class="sprite-shadow shadow-boss"></div>
              </div>
            </div>
          </div>

          <div class="battle-narrator" id="battle-narrator">
            ${state.logs[state.logs.length - 1]}
          </div>
        </div>

        <!-- Botones de los hasta 4 poderes equipados + Auto-pelea -->
        <div class="battle-controls battle-controls-powers" id="battle-controls">
          ${
            state.finished
              ? `
                <div class="battle-result-banner ${state.winner === "player" ? "result-win" : "result-loss"}">
                  <div>
                    <strong>${state.winner === "player" ? `🏆 ¡${companion.name} derrotó a ${boss.name}!` : `💫 ${boss.name} resistió esta vez`}</strong>
                    <p class="muted">
                      ${
                        state.mode === "official"
                          ? "Actualizando resultado oficial..."
                          : "Simulación terminada. ¡Puedes practicar otra vez o cambiar tus 4 poderes abajo!"
                      }
                    </p>
                  </div>
                  <button class="btn btn-primary" id="btn-rematch">🔄 Pelear de nuevo</button>
                </div>
              `
              : `
                ${activePowers
                  .map((p) => {
                    const canAfford = state.energy >= p.energyCost;
                    const cls =
                      p.effectType === "HEAL_SHIELD"
                        ? "btn-action-defend"
                        : p.energyCost >= 60
                          ? `btn-action-special ${canAfford ? "special-glow" : ""}`
                          : "btn-action-attack";
                    return `
                      <button class="btn ${cls}" data-power-id="${p.id}" ${canAfford ? "" : "disabled"} title="${p.description}">
                        <span>${p.icon} ${p.name}</span>
                        <small>${p.energyCost > 0 ? `Costo ${p.energyCost}% ⚡` : `+${p.energyGain}% ⚡`} · ${p.powerMultiplier > 0 ? `x${p.powerMultiplier}` : `Cura ${p.healPct}%`}</small>
                      </button>
                    `;
                  })
                  .join("")}
                <button class="btn btn-ghost btn-action-auto" id="btn-autoplay">
                  <span>${state.autoPlay ? "⏸️ Pausar" : "⚡ Auto-pelea"}</span>
                  <small>${state.autoPlay ? "En curso..." : "Ver simulación"}</small>
                </button>
              `
          }
        </div>

        <details class="battle-log-details" open>
          <summary class="muted">📜 Registro de combate (${state.logs.length})</summary>
          <div class="battle-log" id="battle-log">
            ${state.logs
              .slice()
              .reverse()
              .map((line) => `<p>${line}</p>`)
              .join("")}
          </div>
        </details>
      </section>

      <!-- Acceso rápido al gestor de los 200 poderes y 600 armas -->
      <section class="card">
        <div class="section-header">
          <div>
            <h3>✨ Poderes activos (${activePowers.length}/4) · ${companion.unlockedPowersCount}/${companion.totalPowersCount} desbloqueados</h3>
            <p class="muted">Progreso de nivel: <strong>${companion.bossesDefeatedInLevel || 0} / ${companion.bossesPerLevel || 4} jefes derrotados</strong> para subir a Nv.${companion.level + 1}.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-nav="/arsenal">✨ Cambiar poderes y armas</button>
        </div>
      </section>

      <section class="card">
        <h3>Historial de batallas oficiales</h3>
        <ul class="simple-list">
          ${
            st.history.length === 0
              ? `<li class="muted">Aún no has peleado ninguna batalla oficial.</li>`
              : st.history
                  .map(
                    (b) => `
                    <li>
                      <span>${b.battleDate} · ${b.enemyName}</span>
                      <span class="tag">${b.result === "WIN" ? `🏆 Victoria (+${b.xpEarned} pts)` : `💫 Derrota (+${b.xpEarned} pts)`}</span>
                    </li>
                  `,
                  )
                  .join("")
          }
        </ul>
      </section>
    `;

    bindEvents();
  };

  const updateHudDom = () => {
    const pHpPct = Math.max(0, Math.round((state.playerHp / state.playerMaxHp) * 100));
    const bHpPct = Math.max(0, Math.round((state.bossHp / state.bossMaxHp) * 100));

    const pHpBar = container.querySelector("#player-hp-bar");
    const pHpText = container.querySelector("#player-hp-text");
    const pEnBar = container.querySelector("#player-energy-bar");
    const pEnText = container.querySelector("#player-energy-text");
    const bHpBar = container.querySelector("#boss-hp-bar");
    const bHpText = container.querySelector("#boss-hp-text");
    const roundEl = container.querySelector("#stage-round");
    const shieldEl = container.querySelector("#player-shield");
    const narratorEl = container.querySelector("#battle-narrator");
    const logEl = container.querySelector("#battle-log");
    const summaryEl = container.querySelector(".battle-log-details summary");

    if (pHpBar) {
      pHpBar.style.width = `${pHpPct}%`;
      pHpBar.className = `bar-fill ${getHpBarClass(pHpPct)}`;
    }
    if (pHpText) pHpText.textContent = `${state.playerHp} / ${state.playerMaxHp}`;
    if (pEnBar) {
      pEnBar.style.width = `${state.energy}%`;
      pEnBar.classList.toggle("energy-ready", state.energy >= 80);
    }
    if (pEnText) pEnText.textContent = `${state.energy}%`;
    if (bHpBar) bHpBar.style.width = `${bHpPct}%`;
    if (bHpText) bHpText.textContent = `${state.bossHp} / ${state.bossMaxHp}`;
    if (roundEl) roundEl.textContent = `Turno ${state.round}`;
    if (shieldEl) shieldEl.classList.toggle("shield-active", state.shieldPct > 0);
    if (narratorEl) narratorEl.textContent = state.logs[state.logs.length - 1];
    if (summaryEl) summaryEl.textContent = `📜 Registro de combate (${state.logs.length})`;
    if (logEl) {
      logEl.innerHTML = state.logs
        .slice()
        .reverse()
        .map((line) => `<p>${line}</p>`)
        .join("");
    }

    container.querySelectorAll("[data-power-id]").forEach((btn) => {
      const p = activePowers.find((item) => item.id === btn.dataset.powerId);
      if (!p) return;
      btn.disabled = state.busy || state.energy < p.energyCost;
    });
  };

  const setControlsLocked = (locked) => {
    container.querySelectorAll("[data-power-id]").forEach((btn) => {
      const p = activePowers.find((item) => item.id === btn.dataset.powerId);
      if (!p) return;
      btn.disabled = locked || state.energy < p.energyCost;
    });
  };

  const spawnFloatingText = (targetSelector, text, variant = "damage") => {
    const fxRoot = container.querySelector(targetSelector);
    if (!fxRoot) return;
    const el = document.createElement("span");
    el.className = `float-num float-${variant}`;
    el.textContent = text;
    fxRoot.appendChild(el);
    setTimeout(() => el.remove(), 950);
  };

  const launchProjectile = async (icon, direction = "right") => {
    const proj = container.querySelector("#battle-projectile");
    if (!proj) return;
    proj.textContent = icon;
    proj.className = `battle-projectile fly-${direction}`;
    await sleep(340);
    proj.className = "battle-projectile";
    proj.textContent = "";
  };

  const triggerAnimation = async (selector, className, durationMs = 400) => {
    const el = container.querySelector(selector);
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    await sleep(durationMs);
    el.classList.remove(className);
  };

  const finishBattle = async (winner) => {
    state.finished = true;
    state.winner = winner;
    state.autoPlay = false;
    state.busy = false;

    const koSprite = container.querySelector(winner === "player" ? "#sprite-boss" : "#sprite-player");
    const winSprite = container.querySelector(winner === "player" ? "#sprite-player" : "#sprite-boss");
    koSprite?.classList.add("fighter-ko");
    winSprite?.classList.add("fighter-victory");

    await sleep(450);
    if (!container.isConnected) return;

    if (state.mode === "official") {
      const fRes = await HttpService.request({
        endpoint: ENDPOINTS.BATTLE_FIGHT,
        body: { clientWon: winner === "player", turns: state.logs },
      });
      if (fRes.isCorrect) {
        const unlocked = fRes.data.newlyUnlockedPowers || [];
        const unlockMsg = unlocked.length
          ? ` · ✨ Nuevo poder desbloqueado: ${unlocked.map((p) => `${p.icon} ${p.name}`).join(", ")}`
          : "";
        showToast(`${fRes.message}${unlockMsg}`, winner === "player" ? "success" : "info");
        await sleep(1100);
        if (container.isConnected) {
          navigate("/battle", { replace: true });
        }
        return;
      }
      showToast(fRes.message || "No se pudo registrar la batalla oficial", "error");
    }

    renderPage();
  };

  const executePower = async (power) => {
    if (state.busy || state.finished || !container.isConnected) return;
    if (state.energy < power.energyCost) return;

    state.busy = true;
    state.shieldPct = 0;
    state.bossStunned = false;
    setControlsLocked(true);

    // Consumo o ganancia de energía
    state.energy = Math.max(0, Math.min(100, state.energy - power.energyCost + power.energyGain));

    // 1. Aplicar efecto del poder seleccionado
    if (power.powerMultiplier > 0) {
      const baseCritChance = 0.16 + (companion.gearCritBonus || 0) / 100 + (power.critBonusPct || 0) / 100;
      const isCrit = Math.random() < Math.min(0.85, baseCritChance);

      let mult = power.powerMultiplier;
      if (power.effectType === "EXECUTION" && state.bossHp <= state.bossMaxHp * 0.4) {
        mult *= 1.3;
      }

      const raw = (companion.attackPower + Math.floor(Math.random() * 10)) * mult;
      const dmg = Math.max(1, Math.round(isCrit ? raw * 1.45 : raw));

      let extraNote = "";
      if (power.effectType === "DRAIN" && power.healPct > 0) {
        const heal = Math.max(5, Math.round((state.playerMaxHp * power.healPct) / 100));
        state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
        spawnFloatingText("#player-fx", `+${heal} HP`, "heal");
        extraNote = ` (+${heal} HP)`;
      }
      if (power.effectType === "WEAKEN_HIT" && power.shieldPct > 0) {
        state.shieldPct = power.shieldPct;
        extraNote = ` (debilita ${power.shieldPct}%)`;
      }
      if (power.effectType === "STUN_HIT") {
        state.bossStunned = true;
        extraNote = " (¡aturdido!)";
      }

      state.logs.push(
        `${power.icon} Turno ${state.round}: ${companion.name} usa ${power.name}${isCrit ? " ¡CRÍTICO!" : ""} y causa ${dmg} de daño${extraNote}.`,
      );
      updateHudDom();

      triggerAnimation("#sprite-player", "lunge-right", 360);
      await launchProjectile(power.icon, "right");

      state.bossHp = Math.max(0, state.bossHp - dmg);
      spawnFloatingText("#boss-fx", isCrit ? `💥 -${dmg}!` : `-${dmg}`, isCrit || power.energyCost >= 60 ? "crit" : "damage");
      if (isCrit || power.energyCost >= 60) {
        triggerAnimation("#battle-stage", "arena-shake", 360);
      }
      await triggerAnimation("#sprite-boss", "hit-shake", 360);
      updateHudDom();

      if (state.bossHp <= 0) {
        state.logs.push(`🏆 ¡${boss.name} fue derrotado por ${companion.name}!`);
        updateHudDom();
        await finishBattle("player");
        return;
      }
    } else {
      // Poder de curación + escudo
      const heal = Math.max(8, Math.round((state.playerMaxHp * (power.healPct || 14)) / 100));
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
      state.shieldPct = power.shieldPct || 55;
      state.logs.push(
        `${power.icon} Turno ${state.round}: ${companion.name} usa ${power.name} (+${heal} HP, escudo ${state.shieldPct}%).`,
      );
      spawnFloatingText("#player-fx", `+${heal} HP`, "heal");
      updateHudDom();
      await sleep(460);
    }

    if (!container.isConnected) return;
    await sleep(300);

    // 2. Contraataque del jefe (salvo si fue aturdido)
    if (state.bossStunned) {
      state.logs.push(`💫 ${boss.name} está aturdido y pierde su turno!`);
      spawnFloatingText("#boss-fx", "💫 Aturdido", "blocked");
      state.bossStunned = false;
      state.round += 1;
      updateHudDom();
    } else {
      const bossCrit = Math.random() < (boss.critPct || 10) / 100;
      const baseBossDmg = boss.minAtk + Math.floor(Math.random() * (boss.maxAtk - boss.minAtk + 1));
      const rawBossDmg = bossCrit ? Math.round(baseBossDmg * 1.35) : baseBossDmg;
      const finalBossDmg =
        state.shieldPct > 0
          ? Math.max(1, Math.round(rawBossDmg * (1 - state.shieldPct / 100)))
          : rawBossDmg;

      state.logs.push(
        state.shieldPct > 0
          ? `🛡️ ${boss.name} usa ${boss.attackName}, pero el escudo reduce el daño a ${finalBossDmg}.`
          : `${boss.projectile} ${boss.name} usa ${boss.attackName}${bossCrit ? " ¡CRÍTICO!" : ""} y causa ${finalBossDmg} de daño.`,
      );
      updateHudDom();

      triggerAnimation("#sprite-boss", "lunge-left", 360);
      await launchProjectile(boss.projectile, "left");

      state.playerHp = Math.max(0, state.playerHp - finalBossDmg);
      spawnFloatingText("#player-fx", `-${finalBossDmg}`, state.shieldPct > 0 ? "blocked" : bossCrit ? "crit" : "damage");
      await triggerAnimation("#sprite-player", "hit-shake", 360);

      state.shieldPct = 0;
      state.round += 1;
      updateHudDom();

      if (state.playerHp <= 0) {
        state.logs.push(`💫 ${companion.name} se quedó sin energía en esta ronda.`);
        updateHudDom();
        await finishBattle("boss");
        return;
      }
    }

    state.busy = false;
    setControlsLocked(false);

    if (state.autoPlay && !state.finished && container.isConnected) {
      await sleep(420);
      if (state.autoPlay && !state.finished && container.isConnected) {
        const affordable = activePowers.filter((p) => state.energy >= p.energyCost);
        const healPower = affordable.find((p) => p.effectType === "HEAL_SHIELD");
        const strongest = [...affordable]
          .filter((p) => p.powerMultiplier > 0)
          .sort((a, b) => b.powerMultiplier - a.powerMultiplier)[0];

        const pick =
          state.playerHp < state.playerMaxHp * 0.35 && healPower
            ? healPower
            : strongest || affordable[0];
        if (pick) executePower(pick);
      }
    }
  };

  const bindEvents = () => {
    container.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.autoPlay = false;
        navigate(btn.dataset.nav);
      });
    });

    container.querySelector("#btn-mode-official")?.addEventListener("click", () => {
      state.autoPlay = false;
      mode = "official";
      state = createBattleState("official");
      renderPage();
    });

    container.querySelector("#btn-mode-practice")?.addEventListener("click", () => {
      state.autoPlay = false;
      mode = "practice";
      state = createBattleState("practice");
      renderPage();
    });

    container.querySelector("#btn-reset-sim")?.addEventListener("click", () => {
      state.autoPlay = false;
      state = createBattleState(state.mode);
      renderPage();
    });

    container.querySelector("#btn-rematch")?.addEventListener("click", () => {
      state.autoPlay = false;
      state = createBattleState(state.mode);
      renderPage();
    });

    container.querySelectorAll("[data-power-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const power = activePowers.find((p) => p.id === btn.dataset.powerId);
        if (power) executePower(power);
      });
    });

    container.querySelector("#btn-autoplay")?.addEventListener("click", () => {
      state.autoPlay = !state.autoPlay;
      const autoBtn = container.querySelector("#btn-autoplay");
      if (autoBtn) {
        autoBtn.innerHTML = state.autoPlay
          ? `<span>⏸️ Pausar</span><small>En curso...</small>`
          : `<span>⚡ Auto-pelea</span><small>Ver simulación</small>`;
      }
      if (state.autoPlay && !state.busy && !state.finished) {
        const first = activePowers.find((p) => state.energy >= p.energyCost);
        if (first) executePower(first);
      }
    });

    // Selección de hasta 4 poderes activos (de los 20 desbloqueables)
    container.querySelectorAll("[data-pick-power]").forEach((card) => {
      card.addEventListener("click", () => {
        const pid = card.dataset.pickPower;
        if (selectedPowerIds.includes(pid)) {
          if (selectedPowerIds.length <= 1) {
            showToast("Debes mantener al menos 1 poder equipado", "info");
            return;
          }
          selectedPowerIds = selectedPowerIds.filter((id) => id !== pid);
        } else {
          if (selectedPowerIds.length >= 4) {
            showToast("Máximo 4 poderes activos. Desmarca uno primero para cambiarlo.", "info");
            return;
          }
          selectedPowerIds.push(pid);
        }
        card.classList.toggle("power-selected", selectedPowerIds.includes(pid));
        const countEl = container.querySelector("#selected-powers-count");
        if (countEl) countEl.textContent = String(selectedPowerIds.length);
      });
    });

    container.querySelector("#btn-save-powers")?.addEventListener("click", async () => {
      const pRes = await HttpService.request({
        endpoint: ENDPOINTS.COMPANION_EQUIP_POWERS,
        body: { powerIds: selectedPowerIds },
      });
      if (!pRes.isCorrect) {
        showToast(pRes.message, "error");
        return;
      }
      showToast("✨ Poderes activos actualizados", "success");
      navigate("/battle", { replace: true });
    });
  };

  renderPage();
};

export { BattlePage };

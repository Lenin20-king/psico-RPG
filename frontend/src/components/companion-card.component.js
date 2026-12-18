const SPECIES_EMOJI = {
  FOX: { BABY: "🦊", YOUNG: "🦊", ADULT: "🦊", GUARDIAN: "🔥🦊", MASTER: "✨🦊", LEGEND: "👑🦊" },
  WOLF: { BABY: "🐺", YOUNG: "🐺", ADULT: "🐺", GUARDIAN: "⚡🐺", MASTER: "✨🐺", LEGEND: "👑🐺" },
  OWL: { BABY: "🦉", YOUNG: "🦉", ADULT: "🦉", GUARDIAN: "🌙🦉", MASTER: "✨🦉", LEGEND: "👑🦉" },
  DRAGON: { BABY: "🥚", YOUNG: "🦎", ADULT: "🐉", GUARDIAN: "🔥🐉", MASTER: "✨🐉", LEGEND: "👑🐉" },
  PANDA: { BABY: "🐼", YOUNG: "🐼", ADULT: "🐼", GUARDIAN: "☯️🐼", MASTER: "✨🐼", LEGEND: "👑🐼" },
  PANTHER: { BABY: "🐱", YOUNG: "🐈‍⬛", ADULT: "🐈‍⬛", GUARDIAN: "⚡🐈‍⬛", MASTER: "✨🐈‍⬛", LEGEND: "👑🐈‍⬛" },
};

const CompanionCard = ({ companion, isPsychologist = false, todayTotalCount = null, allCompletedToday = false }) => {
  if (!companion) {
    return `
      <section class="card companion-card">
        <p class="muted">El paciente aún no ha configurado su compañero animal.</p>
      </section>
    `;
  }

  const avatar = SPECIES_EMOJI[companion.species]?.[companion.stage] || "🦊";
  const hpPct = Math.round((companion.hp / companion.maxHp) * 100);
  const gearList = Array.isArray(companion.gear) ? companion.gear : [];
  const charges = companion.battleCharges || 0;
  const unlockedPowers = companion.unlockedPowersCount || 3;
  const totalPowers = companion.totalPowersCount || 200;
  const bossesInLvl = companion.bossesDefeatedInLevel || 0;
  const bossesPerLvl = companion.bossesPerLevel || 4;
  const levelProgressPct = Math.min(100, Math.round((bossesInLvl / bossesPerLvl) * 100));

  const noActivities = todayTotalCount === 0;
  const canFight = !noActivities && (todayTotalCount === null || allCompletedToday) && charges > 0;

  return `
    <section class="card companion-card ${companion.isHurt ? "companion-hurt" : ""}">
      <div class="companion-top">
        <div class="companion-avatar">${avatar}</div>
        <div class="companion-info">
          <div class="companion-header-row">
            <h2>${companion.name}</h2>
            <span class="badge badge-level">Nv. ${companion.level} / ${companion.maxLevel || 1000}</span>
            <span class="pill ${charges > 0 ? "pill-today" : ""}">🎟️ ${charges} pelea${charges === 1 ? "" : "s"}</span>
          </div>
          <p class="muted">${companion.stageLabel} · ${companion.levelTitle}</p>
          <div class="points-strip">
            <span class="pill pill-points">⭐ ${companion.totalPoints} pts</span>
            <span class="pill">⚔️ ATK ${companion.attackPower}${companion.gearAttackBonus ? ` (+${companion.gearAttackBonus})` : ""}</span>
            ${companion.gearCritBonus ? `<span class="pill pill-gear">💥 +${companion.gearCritBonus}% Crit</span>` : ""}
            <span class="pill">✨ ${unlockedPowers}/${totalPowers} poderes</span>
            <span class="pill">🛡️ ${gearList.length}/${companion.maxEquippedWeapons || 4} armas</span>
          </div>
        </div>
      </div>

      <div class="bars-grid">
        <div class="bar-block">
          <div class="bar-label"><span>❤️ Vida (HP)</span><span>${companion.hp} / ${companion.maxHp}</span></div>
          <div class="bar-track"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
        </div>
        <div class="bar-block">
          <div class="bar-label">
            <span>🐉 Progreso Nv.${companion.level} → ${(companion.level || 1) + 1}</span>
            <span>${companion.level >= (companion.maxLevel || 1000) ? "NIVEL MÁXIMO" : `${bossesInLvl} / ${bossesPerLvl} jefes vencidos`}</span>
          </div>
          <div class="bar-track"><div class="bar-fill bar-xp" style="width:${levelProgressPct}%"></div></div>
        </div>
      </div>

      ${
        gearList.length > 0
          ? `
            <div class="gear-strip">
              <span class="gear-strip-title">⚔️ Armas equipadas (${gearList.length}/${companion.maxEquippedWeapons || 4}):</span>
              <div class="gear-chips">
                ${gearList
                  .map(
                    (g) => `
                    <div class="gear-chip" title="${g.note || ""}">
                      <span>${g.icon} <strong>${g.name}</strong> (Nv.${g.upgradeLevel || 1})</span>
                      <small>+${g.effectiveAttack ?? g.bonusAttack} ATK · +${g.effectiveHp ?? g.bonusHp} HP</small>
                    </div>
                  `,
                  )
                  .join("")}
              </div>
            </div>
          `
          : ""
      }

      ${
        companion.penaltyAppliedToday?.hpLost > 0
          ? `<div class="alert alert-warn">⚠️ Ayer quedaron ${companion.penaltyAppliedToday.missedCount} actividades recurrentes sin hacer (-${companion.penaltyAppliedToday.hpLost} HP).</div>`
          : ""
      }

      ${
        !isPsychologist
          ? `<div class="companion-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
               <button class="btn ${canFight ? "btn-battle" : "btn-ghost"}" data-nav="/battle">
                 ${
                   noActivities
                     ? "🔒 Necesitas actividades para comenzar la batalla"
                     : canFight
                       ? `⚔️ ¡Pelear contra Jefe! (${charges} disponibles)`
                       : "⚔️ Arena (Simulación)"
                 }
               </button>
               <button class="btn btn-primary" data-nav="/arsenal">✨ Poderes y Armas</button>
             </div>`
          : ""
      }
    </section>
  `;
};

export { CompanionCard };

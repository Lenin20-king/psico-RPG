import { CompanionCard } from "../components/companion-card.component.js";
import { showToast } from "../components/toast.component.js";
import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "../services/http.service.js";
import { SessionManagerService } from "../services/session-manager.service.js";

const PAGE_SIZE = 24;

const ArsenalPage = async ({ container, navigate }) => {
  const isPsycho = SessionManagerService.isPsychologist();
  const res = await HttpService.request({ endpoint: ENDPOINTS.COMPANION_GET });

  if (!res.isCorrect) {
    container.innerHTML = `<div class="card"><p>${res.message}</p></div>`;
    return;
  }

  const companion = res.data;
  const allPowers = companion.allPowers || [];
  const weaponsCatalog = companion.weaponsCatalog || [];

  let activeTab = isPsycho ? "weapons" : "powers";
  let powerFilter = "AVAILABLE"; // AVAILABLE | EQUIPPED | ALL
  let weaponFilter = isPsycho ? "PSY_AVAILABLE" : "AVAILABLE"; // AVAILABLE | OWNED | USER_ALL | PSY_ALL | PSY_AVAILABLE
  let search = "";
  let visibleLimit = PAGE_SIZE;
  let selectedPowerIds = [...(companion.equippedPowerIds || [])];

  const getFilteredPowers = () => {
    const q = search.trim().toLowerCase();
    let list = allPowers;
    if (powerFilter === "AVAILABLE") list = list.filter((p) => p.unlocked || p.unlockLevel <= companion.level + 30);
    else if (powerFilter === "EQUIPPED") list = list.filter((p) => selectedPowerIds.includes(p.id));
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    return list;
  };

  const getFilteredWeapons = () => {
    const q = search.trim().toLowerCase();
    let list = weaponsCatalog;
    if (weaponFilter === "AVAILABLE") {
      list = list.filter((w) => w.owned || (w.source === "USER" && w.minLevel <= companion.level + 25) || (w.source === "PSYCHOLOGIST" && w.minLevel <= companion.level + 20));
    } else if (weaponFilter === "OWNED") {
      list = list.filter((w) => w.owned);
    } else if (weaponFilter === "USER_ALL") {
      list = list.filter((w) => w.source === "USER");
    } else if (weaponFilter === "PSY_ALL") {
      list = list.filter((w) => w.source === "PSYCHOLOGIST");
    } else if (weaponFilter === "PSY_AVAILABLE") {
      list = list.filter((w) => w.source === "PSYCHOLOGIST" && (w.owned || w.minLevel <= companion.level));
    }
    if (q) list = list.filter((w) => w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q));
    return list;
  };

  const render = () => {
    const filteredPowers = activeTab === "powers" ? getFilteredPowers() : [];
    const filteredWeapons = activeTab === "weapons" ? getFilteredWeapons() : [];
    const shownPowers = filteredPowers.slice(0, visibleLimit);
    const shownWeapons = filteredWeapons.slice(0, visibleLimit);

    container.innerHTML = `
      ${CompanionCard({ companion, isPsychologist: isPsycho })}

      <section class="card">
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "powers" ? "tab-active" : ""}" data-tab="powers">
            ✨ Poderes (${companion.unlockedPowersCount}/${companion.totalPowersCount})
          </button>
          <button type="button" class="tab-btn ${activeTab === "weapons" ? "tab-active" : ""}" data-tab="weapons">
            ⚔️ Armas (${weaponsCatalog.length} total · ${(companion.gear || []).length}/${companion.maxEquippedWeapons || 4} equip.)
          </button>
        </div>

        <div class="video-url-row mt-12">
          <input type="text" id="arsenal-search" value="${search}" placeholder="Buscar por nombre o efecto..." />
          ${
            activeTab === "powers"
              ? `
                <select id="power-filter" class="boss-select" style="flex:0 0 210px;">
                  <option value="AVAILABLE" ${powerFilter === "AVAILABLE" ? "selected" : ""}>Desbloqueados y próximos</option>
                  <option value="EQUIPPED" ${powerFilter === "EQUIPPED" ? "selected" : ""}>Mis 4 equipados</option>
                  <option value="ALL" ${powerFilter === "ALL" ? "selected" : ""}>Todos los 200 poderes</option>
                </select>
              `
              : `
                <select id="weapon-filter" class="boss-select" style="flex:0 0 230px;">
                  ${isPsycho ? `<option value="PSY_AVAILABLE" ${weaponFilter === "PSY_AVAILABLE" ? "selected" : ""}>🎁 Enviables a Nv.${companion.level}</option>` : ""}
                  <option value="AVAILABLE" ${weaponFilter === "AVAILABLE" ? "selected" : ""}>Disponibles y próximas</option>
                  <option value="OWNED" ${weaponFilter === "OWNED" ? "selected" : ""}>Mis armas poseídas</option>
                  <option value="USER_ALL" ${weaponFilter === "USER_ALL" ? "selected" : ""}>400 Armas de Usuario</option>
                  <option value="PSY_ALL" ${weaponFilter === "PSY_ALL" ? "selected" : ""}>200 Armas de Psicóloga</option>
                </select>
              `
          }
        </div>

        ${
          activeTab === "powers"
            ? `
              <div class="mt-16">
                <div class="section-header">
                  <div>
                    <h3>✨ Poderes de ${companion.name} (${filteredPowers.length} mostrados de 200)</h3>
                    <p class="muted">Puntos: <strong>⭐ ${companion.totalPoints} pts</strong> · Máx. 4 activos · Mejorables hasta Nv. 10.</p>
                  </div>
                  ${
                    !isPsycho
                      ? `<button class="btn btn-primary btn-sm" id="btn-save-powers">
                           💾 Guardar 4 activos (<span id="selected-powers-count">${selectedPowerIds.length}</span>/4)
                         </button>`
                      : ""
                  }
                </div>

                <div class="powers-grid mt-12">
                  ${shownPowers
                    .map((p) => {
                      const isSel = selectedPowerIds.includes(p.id);
                      return `
                        <div class="power-card ${p.unlocked ? "power-unlocked" : "power-locked"} ${isSel ? "power-selected" : ""}">
                          <div class="power-card-top">
                            <span class="power-icon">${p.icon}</span>
                            <strong>${p.name}</strong>
                            <span class="badge ${p.unlocked ? "badge-level" : ""}">
                              ${p.unlocked ? `Nv.${p.upgradeLevel}/10` : `🔒 Nv.${p.unlockLevel}`}
                            </span>
                          </div>
                          <p class="muted power-desc">${p.description}</p>
                          <div class="power-meta">
                            <span>${p.energyCost > 0 ? `⚡ Costo ${p.energyCost}%` : `⚡ +${p.energyGain}%`}</span>
                            ${p.powerMultiplier > 0 ? `<span>⚔️ x${p.powerMultiplier}</span>` : ""}
                            ${p.healPct > 0 ? `<span>💚 +${p.healPct}%</span>` : ""}
                            ${p.shieldPct > 0 ? `<span>🛡️ ${p.shieldPct}%</span>` : ""}
                          </div>
                          ${
                            !isPsycho && p.unlocked
                              ? `
                                <div class="weapon-actions">
                                  <button type="button" class="btn btn-sm ${isSel ? "btn-success" : "btn-ghost"}" data-pick-power="${p.id}">
                                    ${isSel ? "✅ Equipado" : "Equipar"}
                                  </button>
                                  ${
                                    p.nextUpgradeCost
                                      ? `<button type="button" class="btn btn-sm btn-primary" data-upgrade-power="${p.id}">⬆️ +1 (${p.nextUpgradeCost} pts)</button>`
                                      : `<span class="badge badge-done">MAX</span>`
                                  }
                                </div>
                              `
                              : ""
                          }
                        </div>
                      `;
                    })
                    .join("")}
                </div>

                ${
                  filteredPowers.length > visibleLimit
                    ? `<button type="button" class="btn btn-ghost btn-block mt-12" id="btn-load-more">
                         Ver más poderes (${shownPowers.length} / ${filteredPowers.length})
                       </button>`
                    : ""
                }
              </div>
            `
            : `
              <div class="mt-16">
                <div class="section-header">
                  <div>
                    <h3>⚔️ Catálogo de Armas (${filteredWeapons.length} en este filtro · 600 totales)</h3>
                    <p class="muted">Puntos: <strong>⭐ ${companion.totalPoints} pts</strong> · 400 de usuario + 200 exclusivas de psicóloga · Máx. 4 equipadas · Mejorables hasta Nv. 10.</p>
                  </div>
                </div>

                <div class="powers-grid mt-12">
                  ${shownWeapons
                    .map(
                      (w) => `
                      <div class="power-card ${w.source === "PSYCHOLOGIST" ? "weapon-psycho-card" : ""} ${w.owned ? "power-unlocked" : "power-locked"} ${w.equipped ? "power-selected" : ""}">
                        <div class="power-card-top">
                          <span class="power-icon">${w.icon}</span>
                          <strong>${w.name}</strong>
                          <span class="badge ${w.owned ? "badge-done" : w.source === "PSYCHOLOGIST" ? "tag-psycho" : "badge-level"}">
                            ${w.owned ? `Nv.${w.upgradeLevel}/10` : w.source === "PSYCHOLOGIST" ? `👑 Nv.${w.minLevel}+` : `Nv.${w.minLevel}+ · ${w.unlockCostPoints} pts`}
                          </span>
                        </div>
                        <p class="muted power-desc">${w.description}</p>
                        <div class="power-meta">
                          <span>⚔️ +${w.effectiveAttack} ATK</span>
                          <span>❤️ +${w.effectiveHp} HP</span>
                          <span>💥 +${w.effectiveCritPct}% Crit</span>
                        </div>
                        <div class="weapon-actions">
                          ${
                            w.source === "PSYCHOLOGIST"
                              ? isPsycho
                                ? w.owned
                                  ? `<button type="button" class="btn btn-sm btn-danger-ghost" data-remove-gear-id="${w.gearId}">Retirar</button>`
                                  : `<button type="button" class="btn btn-sm btn-battle" data-grant-weapon="${w.key}" ${w.canPsychologistGrant ? "" : "disabled"}>
                                       ${w.canPsychologistGrant ? "🎁 Enviar al paciente" : `🔒 Req. Nv.${w.minLevel}`}
                                     </button>`
                                : w.owned
                                  ? `
                                    <button type="button" class="btn btn-sm ${w.equipped ? "btn-success" : "btn-ghost"}" data-equip-gear="${w.gearId}" data-next="${!w.equipped}">
                                      ${w.equipped ? "✅ Equipada" : "Equipar"}
                                    </button>
                                    ${
                                      w.nextUpgradeCost
                                        ? `<button type="button" class="btn btn-sm btn-primary" data-upgrade-gear="${w.gearId}">⬆️ +1 (${w.nextUpgradeCost} pts)</button>`
                                        : `<span class="badge badge-done">MAX</span>`
                                    }
                                  `
                                  : `<span class="tag tag-psycho">🎁 Exclusiva psicóloga</span>`
                              : !isPsycho
                                ? w.owned
                                  ? `
                                    <button type="button" class="btn btn-sm ${w.equipped ? "btn-success" : "btn-ghost"}" data-equip-gear="${w.gearId}" data-next="${!w.equipped}">
                                      ${w.equipped ? "✅ Equipada" : "Equipar"}
                                    </button>
                                    ${
                                      w.nextUpgradeCost
                                        ? `<button type="button" class="btn btn-sm btn-primary" data-upgrade-gear="${w.gearId}">⬆️ +1 (${w.nextUpgradeCost} pts)</button>`
                                        : `<span class="badge badge-done">MAX</span>`
                                    }
                                  `
                                  : `<button type="button" class="btn btn-sm btn-primary" data-unlock-weapon="${w.key}" ${w.canUnlock ? "" : "disabled"}>
                                       ${companion.level < w.minLevel ? `🔒 Req. Nv.${w.minLevel}` : `🔓 Desbloquear (${w.unlockCostPoints} pts)`}
                                     </button>`
                                : `<span class="tag">Arma de usuario</span>`
                          }
                        </div>
                      </div>
                    `,
                    )
                    .join("")}
                </div>

                ${
                  filteredWeapons.length > visibleLimit
                    ? `<button type="button" class="btn btn-ghost btn-block mt-12" id="btn-load-more">
                         Ver más armas (${shownWeapons.length} / ${filteredWeapons.length})
                       </button>`
                    : ""
                }
              </div>
            `
        }
      </section>
    `;

    bindEvents();
  };

  const bindEvents = () => {
    container.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.nav));
    });

    container.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        visibleLimit = PAGE_SIZE;
        render();
      });
    });

    container.querySelector("#arsenal-search")?.addEventListener("input", (e) => {
      search = e.target.value;
      visibleLimit = PAGE_SIZE;
      render();
      const inp = container.querySelector("#arsenal-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(search.length, search.length);
      }
    });

    container.querySelector("#power-filter")?.addEventListener("change", (e) => {
      powerFilter = e.target.value;
      visibleLimit = PAGE_SIZE;
      render();
    });

    container.querySelector("#weapon-filter")?.addEventListener("change", (e) => {
      weaponFilter = e.target.value;
      visibleLimit = PAGE_SIZE;
      render();
    });

    container.querySelector("#btn-load-more")?.addEventListener("click", () => {
      visibleLimit += PAGE_SIZE;
      render();
    });

    container.querySelectorAll("[data-pick-power]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.pickPower;
        if (selectedPowerIds.includes(pid)) {
          if (selectedPowerIds.length <= 1) {
            showToast("Debes mantener al menos 1 poder equipado", "info");
            return;
          }
          selectedPowerIds = selectedPowerIds.filter((id) => id !== pid);
        } else {
          if (selectedPowerIds.length >= 4) {
            showToast("Máximo 4 poderes activos. Quita uno primero.", "info");
            return;
          }
          selectedPowerIds.push(pid);
        }
        render();
      });
    });

    container.querySelector("#btn-save-powers")?.addEventListener("click", async () => {
      const r = await HttpService.request({
        endpoint: ENDPOINTS.COMPANION_EQUIP_POWERS,
        body: { powerIds: selectedPowerIds },
      });
      if (r.isCorrect) {
        showToast("✨ Poderes activos guardados", "success");
        navigate("/arsenal", { replace: true });
      } else {
        showToast(r.message, "error");
      }
    });

    container.querySelectorAll("[data-upgrade-power]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_POWER_UPGRADE,
          pathParams: { powerId: btn.dataset.upgradePower },
        });
        showToast(r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) navigate("/arsenal", { replace: true });
      });
    });

    container.querySelectorAll("[data-unlock-weapon]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_WEAPON_UNLOCK,
          pathParams: { weaponKey: btn.dataset.unlockWeapon },
        });
        showToast(r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) navigate("/arsenal", { replace: true });
      });
    });

    container.querySelectorAll("[data-equip-gear]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_GEAR_EQUIP,
          pathParams: { id: btn.dataset.equipGear },
          body: { equipped: btn.dataset.next === "true" },
        });
        showToast(r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) navigate("/arsenal", { replace: true });
      });
    });

    container.querySelectorAll("[data-upgrade-gear]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_GEAR_UPGRADE,
          pathParams: { id: btn.dataset.upgradeGear },
        });
        showToast(r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) navigate("/arsenal", { replace: true });
      });
    });

    container.querySelectorAll("[data-grant-weapon]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_GEAR_GRANT,
          body: { weaponKey: btn.dataset.grantWeapon },
        });
        showToast(r.message, r.isCorrect ? "success" : "error");
        if (r.isCorrect) navigate("/arsenal", { replace: true });
      });
    });

    container.querySelectorAll("[data-remove-gear-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const r = await HttpService.request({
          endpoint: ENDPOINTS.COMPANION_GEAR_DELETE,
          pathParams: { id: btn.dataset.removeGearId },
        });
        if (r.isCorrect) {
          showToast("Arma retirada", "info");
          navigate("/arsenal", { replace: true });
        }
      });
    });
  };

  render();
};

export { ArsenalPage };

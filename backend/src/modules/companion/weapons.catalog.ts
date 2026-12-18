export const MAX_WEAPON_UPGRADE_LEVEL = 10;
export const MAX_EQUIPPED_WEAPONS = 4;

export interface WeaponDefinition {
  key: string;
  name: string;
  icon: string;
  source: 'USER' | 'PSYCHOLOGIST';
  minLevel: number;
  unlockCostPoints: number;
  bonusAttack: number;
  bonusHp: number;
  bonusCritPct: number;
  description: string;
}

const USER_WEAPON_TYPES: Array<[string, string, string]> = [
  ['charm', 'Amuleto', '🪵'],
  ['dagger', 'Daga', '🗡️'],
  ['ring', 'Anillo', '💍'],
  ['lantern', 'Linterna', '🏮'],
  ['buckler', 'Broquel', '🛡️'],
  ['bow', 'Arco', '🏹'],
  ['blade', 'Espada', '⚔️'],
  ['staff', 'Báculo', '🪄'],
  ['spear', 'Lanza', '🔱'],
  ['axe', 'Hacha', '🪓'],
  ['orb', 'Orbe', '🔮'],
  ['katana', 'Katana', '⚡'],
  ['halberd', 'Alabarda', '☄️'],
  ['mace', 'Maza', '🔨'],
  ['mirror', 'Espejo', '🪞'],
  ['crown', 'Corona', '👑'],
  ['scythe', 'Guadaña', '🌙'],
  ['saber', 'Sable', '♦️'],
  ['bell', 'Campana', '🔔'],
  ['relic', 'Reliquia', '🏆'],
];

const USER_MATERIALS = [
  'de Madera', 'de Piedra', 'de Cobre', 'de Bronce', 'de Hierro',
  'de Acero', 'de Plata', 'de Cuarzo', 'de Ámbar', 'de Jade',
  'de Cobalto', 'de Rubí', 'de Esmeralda', 'de Obsidiana', 'de Cristal',
  'Solar', 'Lunar', 'Astral', 'del Eclipse', 'del Milenio',
];

const PSY_WEAPON_TYPES: Array<[string, string, string]> = [
  ['compass', 'Brújula Terapéutica', '🧭'],
  ['blade', 'Espada de Serenidad', '✨'],
  ['aegis', 'Égida de Resiliencia', '💠'],
  ['spear', 'Lanza de Claridad', '⚡'],
  ['lantern', 'Faro de Empatía', '🏮'],
  ['bow', 'Arco de Enfoque', '🏹'],
  ['staff', 'Báculo de Armonía', '🪄'],
  ['axe', 'Hacha del Coraje', '🪓'],
  ['shield', 'Escudo Mindfulness', '🛡️'],
  ['scepter', 'Cetro Celestial', '👑'],
];

const PSY_TIERS = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'Supremo',
];

// 400 armas desbloqueables por el usuario (Nv. 1 a Nv. 1000)
const build400UserWeapons = (): WeaponDefinition[] => {
  const list: WeaponDefinition[] = [];
  for (let i = 0; i < 400; i++) {
    const matIdx = Math.floor(i / 20); // 0..19
    const typeIdx = i % 20; // 0..19
    const [typeKey, typeName, icon] = USER_WEAPON_TYPES[typeIdx];
    const matName = USER_MATERIALS[matIdx];
    const minLevel = i === 0 ? 1 : Math.min(1000, Math.round((i * 1000) / 399));
    const tier = i + 1;

    list.push({
      key: `usr_${matIdx + 1}_${typeKey}`,
      name: `${typeName} ${matName}`,
      icon,
      source: 'USER',
      minLevel,
      unlockCostPoints: Math.round(10 + tier * 1.1),
      bonusAttack: Math.round(5 + tier * 2.2 + Math.pow(tier, 1.2) * 0.25),
      bonusHp: Math.round(15 + tier * 5.2 + Math.pow(tier, 1.22) * 0.6),
      bonusCritPct: Math.min(26, 2 + Math.floor(tier / 16)),
      description: `Arma de rango ${matIdx + 1} desbloqueable desde Nivel ${minLevel}.`,
    });
  }
  return list;
};

// 200 armas exclusivas de la Psicóloga (las más poderosas, 1 cada 5 niveles de Nv. 1 a Nv. 995)
const build200PsychoWeapons = (): WeaponDefinition[] => {
  const list: WeaponDefinition[] = [];
  for (let i = 0; i < 200; i++) {
    const tierIdx = Math.floor(i / 10); // 0..19
    const typeIdx = i % 10; // 0..9
    const [typeKey, typeName, icon] = PSY_WEAPON_TYPES[typeIdx];
    const roman = PSY_TIERS[tierIdx];
    const minLevel = i === 0 ? 1 : Math.min(995, i * 5);
    const rank = i + 1;

    list.push({
      key: `psy_${tierIdx + 1}_${typeKey}`,
      name: `${typeName} ${roman}`,
      icon,
      source: 'PSYCHOLOGIST',
      minLevel,
      unlockCostPoints: 0,
      bonusAttack: Math.round(20 + rank * 6.5 + Math.pow(rank, 1.28) * 0.9),
      bonusHp: Math.round(50 + rank * 15 + Math.pow(rank, 1.28) * 2.2),
      bonusCritPct: Math.min(40, 6 + Math.floor(rank / 6)),
      description: `Arma especial de psicóloga (Nivel ${minLevel}+). Supera ampliamente al equipo común.`,
    });
  }
  return list;
};

// 600 armas en total (400 usuario + 200 psicóloga)
export const WEAPONS_CATALOG: WeaponDefinition[] = [
  ...build400UserWeapons(),
  ...build200PsychoWeapons(),
];

export function getWeaponUpgradeCost(currentUpgradeLevel: number): number {
  return 10 + currentUpgradeLevel * 12;
}

export function getEffectiveWeaponStats(
  base: { bonusAttack: number; bonusHp: number; bonusCritPct: number },
  upgradeLevel = 1,
) {
  const lvl = Math.max(1, Math.min(MAX_WEAPON_UPGRADE_LEVEL, upgradeLevel));
  const mult = 1 + (lvl - 1) * 0.16;
  return {
    upgradeLevel: lvl,
    maxUpgradeLevel: MAX_WEAPON_UPGRADE_LEVEL,
    bonusAttack: Math.round(base.bonusAttack * mult),
    bonusHp: Math.round(base.bonusHp * mult),
    bonusCritPct: Math.min(60, Math.round(base.bonusCritPct + (lvl - 1) * 2)),
    nextUpgradeCost: lvl < MAX_WEAPON_UPGRADE_LEVEL ? getWeaponUpgradeCost(lvl) : null,
  };
}

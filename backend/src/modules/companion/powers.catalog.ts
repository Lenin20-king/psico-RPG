import { CompanionSpecies } from '../../entities/companion.entity';

export const MAX_LEVEL = 1000;
export const BOSSES_PER_LEVEL = 4; // 4 veces más difícil subir de nivel (requiere derrotar 4 jefes)
export const MAX_POWER_UPGRADE_LEVEL = 10;
export const POWERS_PER_SPECIES = 200; // 200 por animal × 6 animales = 1,200 poderes únicos

export type PowerEffectType =
  | 'DAMAGE'
  | 'CRIT_STRIKE'
  | 'MULTI_HIT'
  | 'DRAIN'
  | 'HEAL_SHIELD'
  | 'STUN_HIT'
  | 'WEAKEN_HIT'
  | 'EXECUTION';

export interface AnimalPower {
  id: string;
  species: CompanionSpecies;
  name: string;
  icon: string;
  unlockLevel: number;
  energyCost: number;
  energyGain: number;
  effectType: PowerEffectType;
  powerMultiplier: number;
  healPct: number;
  shieldPct: number;
  critBonusPct: number;
  description: string;
}

export const SPECIES_INFO: Record<CompanionSpecies, { label: string; emoji: string; trait: string }> = {
  FOX: { label: 'Zorro', emoji: '🦊', trait: 'Ágil y fuego místico' },
  WOLF: { label: 'Lobo', emoji: '🐺', trait: 'Fuerza y relámpago' },
  OWL: { label: 'Búho', emoji: '🦉', trait: 'Estrategia y calma lunar' },
  DRAGON: { label: 'Dragón', emoji: '🐉', trait: 'Poder ancestral y llamas' },
  PANDA: { label: 'Panda', emoji: '🐼', trait: 'Equilibrio, defensa y sanación zen' },
  PANTHER: { label: 'Pantera', emoji: '🐈‍⬛', trait: 'Sigilo, sombra y críticos letales' },
};

const TIER_RANKS = [
  'Básico', 'Ágil', 'Férreo', 'Místico', 'Solar', 'Lunar', 'Tormenta', 'Rubí', 'Obsidiana', 'Astral',
  'Titán', 'Eclipse', 'Fénix', 'Cósmico', 'Ancestral', 'Imperial', 'Divino', 'Infinito', 'Eterno', 'Supremo',
];

const SPECIES_POWER_FAMILIES: Record<
  CompanionSpecies,
  Array<{
    key: string;
    baseName: string;
    icon: string;
    effectType: PowerEffectType;
    baseEnergyCost: number;
    baseEnergyGain: number;
    baseMult: number;
    baseHeal: number;
    baseShield: number;
    baseCrit: number;
  }>
> = {
  FOX: [
    { key: 'paw', baseName: 'Zarpazo', icon: '🐾', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 35, baseMult: 1.0, baseHeal: 0, baseShield: 0, baseCrit: 5 },
    { key: 'breath', baseName: 'Respiro Kitsune', icon: '🍃', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 30, baseMult: 0, baseHeal: 14, baseShield: 55, baseCrit: 0 },
    { key: 'spark', baseName: 'Chispa Ígnea', icon: '🔥', effectType: 'DAMAGE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'step', baseName: 'Paso Ilusorio', icon: '💨', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.25, baseHeal: 0, baseShield: 48, baseCrit: 5 },
    { key: 'tails', baseName: 'Ráfaga de Colas', icon: '🦊', effectType: 'MULTI_HIT', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.65, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'fang', baseName: 'Colmillo Carmesí', icon: '🦷', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 15, baseShield: 0, baseCrit: 8 },
    { key: 'flash', baseName: 'Destello Zorro', icon: '☀️', effectType: 'STUN_HIT', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'cut', baseName: 'Corte Rubí', icon: '♦️', effectType: 'CRIT_STRIKE', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.65, baseHeal: 0, baseShield: 0, baseCrit: 40 },
    { key: 'sanctuary', baseName: 'Santuario Zorro', icon: '✨', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 15, baseMult: 0, baseHeal: 30, baseShield: 72, baseCrit: 0 },
    { key: 'zenith', baseName: 'Ascensión Kitsune', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.15, baseHeal: 0, baseShield: 0, baseCrit: 30 },
  ],
  WOLF: [
    { key: 'bite', baseName: 'Mordida', icon: '🐺', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 35, baseMult: 1.05, baseHeal: 0, baseShield: 0, baseCrit: 6 },
    { key: 'guard', baseName: 'Guardia Manada', icon: '🛡️', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 30, baseMult: 0, baseHeal: 13, baseShield: 60, baseCrit: 0 },
    { key: 'howl', baseName: 'Aullido Voltio', icon: '⚡', effectType: 'DAMAGE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'frost', baseName: 'Colmillo Glaciar', icon: '❄️', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.3, baseHeal: 0, baseShield: 50, baseCrit: 5 },
    { key: 'pounce', baseName: 'Salto Alfa', icon: '💥', effectType: 'CRIT_STRIKE', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.6, baseHeal: 0, baseShield: 0, baseCrit: 38 },
    { key: 'hunt', baseName: 'Instinto Cazador', icon: '🩸', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.55, baseHeal: 15, baseShield: 0, baseCrit: 8 },
    { key: 'roar', baseName: 'Rugido Trueno', icon: '🌩️', effectType: 'STUN_HIT', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'rush', baseName: 'Carrera Tormenta', icon: '🌪️', effectType: 'MULTI_HIT', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.85, baseHeal: 0, baseShield: 0, baseCrit: 12 },
    { key: 'fur', baseName: 'Pelaje Lunar', icon: '🌕', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 15, baseMult: 0, baseHeal: 28, baseShield: 75, baseCrit: 0 },
    { key: 'fenrir', baseName: 'Furia Fenrir', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.2, baseHeal: 0, baseShield: 0, baseCrit: 35 },
  ],
  OWL: [
    { key: 'dart', baseName: 'Pluma Veloz', icon: '🪶', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 38, baseMult: 0.98, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'calm', baseName: 'Calma Nocturna', icon: '🌙', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 32, baseMult: 0, baseHeal: 16, baseShield: 58, baseCrit: 0 },
    { key: 'gust', baseName: 'Ráfaga Lunar', icon: '💨', effectType: 'DAMAGE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'gaze', baseName: 'Mirada Serena', icon: '👁️', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.25, baseHeal: 0, baseShield: 55, baseCrit: 5 },
    { key: 'dive', baseName: 'Picada Estelar', icon: '🌠', effectType: 'CRIT_STRIKE', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.6, baseHeal: 0, baseShield: 0, baseCrit: 42 },
    { key: 'siphon', baseName: 'Sifón de Sueños', icon: '🔮', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 17, baseShield: 0, baseCrit: 8 },
    { key: 'hoot', baseName: 'Canto Hipnótico', icon: '🎵', effectType: 'STUN_HIT', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'wings', baseName: 'Alas Estelares', icon: '🪽', effectType: 'MULTI_HIT', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.8, baseHeal: 0, baseShield: 0, baseCrit: 12 },
    { key: 'refuge', baseName: 'Refugio Astral', icon: '🌌', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 20, baseMult: 0, baseHeal: 36, baseShield: 78, baseCrit: 0 },
    { key: 'oracle', baseName: 'Sentencia Oráculo', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.15, baseHeal: 0, baseShield: 0, baseCrit: 35 },
  ],
  DRAGON: [
    { key: 'claw', baseName: 'Garra Brasa', icon: '🔥', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 35, baseMult: 1.05, baseHeal: 0, baseShield: 0, baseCrit: 6 },
    { key: 'scales', baseName: 'Escamas Acero', icon: '🐉', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 30, baseMult: 0, baseHeal: 13, baseShield: 62, baseCrit: 0 },
    { key: 'breath', baseName: 'Aliento Fuego', icon: '☄️', effectType: 'DAMAGE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.55, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'wing', baseName: 'Vendaval Wyrm', icon: '🌪️', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.3, baseHeal: 0, baseShield: 48, baseCrit: 6 },
    { key: 'slam', baseName: 'Golpe Sísmico', icon: '💥', effectType: 'STUN_HIT', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'magma', baseName: 'Corazón Magma', icon: '🌋', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.55, baseHeal: 16, baseShield: 0, baseCrit: 8 },
    { key: 'plasma', baseName: 'Colmillo Plasma', icon: '⚡', effectType: 'CRIT_STRIKE', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.7, baseHeal: 0, baseShield: 0, baseCrit: 42 },
    { key: 'meteor', baseName: 'Lluvia Meteoros', icon: '☄️', effectType: 'MULTI_HIT', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.9, baseHeal: 0, baseShield: 0, baseCrit: 12 },
    { key: 'phoenix', baseName: 'Sangre Fénix', icon: '❤️‍🔥', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 15, baseMult: 0, baseHeal: 34, baseShield: 80, baseCrit: 0 },
    { key: 'cataclysm', baseName: 'Cataclismo Eterno', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.25, baseHeal: 0, baseShield: 0, baseCrit: 38 },
  ],
  PANDA: [
    { key: 'palm', baseName: 'Palma Bambú', icon: '🎍', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 36, baseMult: 1.0, baseHeal: 0, baseShield: 0, baseCrit: 5 },
    { key: 'zen', baseName: 'Meditación Zen', icon: '🧘', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 32, baseMult: 0, baseHeal: 18, baseShield: 65, baseCrit: 0 },
    { key: 'roll', baseName: 'Giro Rodante', icon: '🐼', effectType: 'DAMAGE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'mist', baseName: 'Niebla de Té', icon: '🍵', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.25, baseHeal: 0, baseShield: 58, baseCrit: 5 },
    { key: 'stomp', baseName: 'Pisotón Jade', icon: '🪨', effectType: 'STUN_HIT', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 8 },
    { key: 'harmony', baseName: 'Armonía Loto', icon: '🪷', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 20, baseShield: 0, baseCrit: 8 },
    { key: 'chi', baseName: 'Onda Chi', icon: '☯️', effectType: 'CRIT_STRIKE', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.65, baseHeal: 0, baseShield: 0, baseCrit: 40 },
    { key: 'twins', baseName: 'Palmas Chi', icon: '👐', effectType: 'MULTI_HIT', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.85, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'temple', baseName: 'Muralla Templo', icon: '⛩️', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 20, baseMult: 0, baseHeal: 40, baseShield: 84, baseCrit: 0 },
    { key: 'nirvana', baseName: 'Juicio Nirvana', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.2, baseHeal: 0, baseShield: 0, baseCrit: 32 },
  ],
  PANTHER: [
    { key: 'scratch', baseName: 'Garra Sombría', icon: '🐈‍⬛', effectType: 'DAMAGE', baseEnergyCost: 0, baseEnergyGain: 36, baseMult: 1.05, baseHeal: 0, baseShield: 0, baseCrit: 10 },
    { key: 'cloak', baseName: 'Manto Nocturno', icon: '🌑', effectType: 'HEAL_SHIELD', baseEnergyCost: 0, baseEnergyGain: 30, baseMult: 0, baseHeal: 12, baseShield: 60, baseCrit: 0 },
    { key: 'phantom', baseName: 'Corte Fantasma', icon: '⚡', effectType: 'CRIT_STRIKE', baseEnergyCost: 35, baseEnergyGain: 0, baseMult: 1.45, baseHeal: 0, baseShield: 0, baseCrit: 35 },
    { key: 'veil', baseName: 'Velo Oscuro', icon: '🌫️', effectType: 'WEAKEN_HIT', baseEnergyCost: 40, baseEnergyGain: 0, baseMult: 1.3, baseHeal: 0, baseShield: 52, baseCrit: 10 },
    { key: 'slash', baseName: 'Ráfaga Sombra', icon: '⚔️', effectType: 'MULTI_HIT', baseEnergyCost: 50, baseEnergyGain: 0, baseMult: 1.75, baseHeal: 0, baseShield: 0, baseCrit: 15 },
    { key: 'drain', baseName: 'Colmillo Eclipse', icon: '🦇', effectType: 'DRAIN', baseEnergyCost: 55, baseEnergyGain: 0, baseMult: 1.55, baseHeal: 16, baseShield: 0, baseCrit: 12 },
    { key: 'ambush', baseName: 'Emboscada Astral', icon: '⭐', effectType: 'STUN_HIT', baseEnergyCost: 60, baseEnergyGain: 0, baseMult: 1.5, baseHeal: 0, baseShield: 0, baseCrit: 15 },
    { key: 'obsidian', baseName: 'Filo Obsidiana', icon: '🖤', effectType: 'CRIT_STRIKE', baseEnergyCost: 65, baseEnergyGain: 0, baseMult: 1.8, baseHeal: 0, baseShield: 0, baseCrit: 52 },
    { key: 'hide', baseName: 'Sombra Nebulosa', icon: '🌌', effectType: 'HEAL_SHIELD', baseEnergyCost: 55, baseEnergyGain: 15, baseMult: 0, baseHeal: 30, baseShield: 78, baseCrit: 0 },
    { key: 'void', baseName: 'Ejecución Vacío', icon: '👑', effectType: 'EXECUTION', baseEnergyCost: 85, baseEnergyGain: 0, baseMult: 2.3, baseHeal: 0, baseShield: 0, baseCrit: 45 },
  ],
};

function generate200PowersForSpecies(species: CompanionSpecies): AnimalPower[] {
  const families = SPECIES_POWER_FAMILIES[species];
  const result: AnimalPower[] = [];

  for (let i = 0; i < POWERS_PER_SPECIES; i++) {
    const tierIdx = Math.floor(i / 10); // 0..19 (20 tiers × 10 familias = 200 poderes únicos)
    const fam = families[i % 10];
    const rankName = TIER_RANKS[tierIdx];
    const unlockLevel = i < 3 ? 1 : Math.min(MAX_LEVEL, Math.round((i * MAX_LEVEL) / (POWERS_PER_SPECIES - 1)));
    const scale = 1 + tierIdx * 0.085; // Crecimiento progresivo hasta ~2.6x en tier 20

    const mult = fam.baseMult > 0 ? Number((fam.baseMult * scale).toFixed(2)) : 0;
    const heal = fam.baseHeal > 0 ? Math.min(75, Math.round(fam.baseHeal + tierIdx * 1.6)) : 0;
    const shield = fam.baseShield > 0 ? Math.min(90, Math.round(fam.baseShield + tierIdx * 1.1)) : 0;
    const crit = fam.baseCrit > 0 ? Math.min(70, Math.round(fam.baseCrit + tierIdx * 1.1)) : 0;

    const descParts: string[] = [];
    if (mult > 0) descParts.push(`Daño x${mult}`);
    if (crit >= 25) descParts.push(`+${crit}% crítico`);
    if (heal > 0) descParts.push(`Cura ${heal}% HP`);
    if (shield > 0) descParts.push(`Escudo/Debilita ${shield}%`);
    if (fam.effectType === 'STUN_HIT') descParts.push('Aturde 1 turno');
    if (fam.effectType === 'EXECUTION') descParts.push('Letal bajo 40% HP');
    if (fam.baseEnergyGain > 0) descParts.push(`+${fam.baseEnergyGain}% ⚡`);

    result.push({
      id: `${species.toLowerCase()}_t${tierIdx + 1}_${fam.key}`,
      species,
      name: `${fam.baseName} ${rankName}`,
      icon: fam.icon,
      unlockLevel,
      energyCost: fam.baseEnergyCost,
      energyGain: fam.baseEnergyGain,
      effectType: fam.effectType,
      powerMultiplier: mult,
      healPct: heal,
      shieldPct: shield,
      critBonusPct: crit,
      description: descParts.join(' · '),
    });
  }
  return result;
}

export const POWERS_BY_SPECIES: Record<CompanionSpecies, AnimalPower[]> = {
  FOX: generate200PowersForSpecies('FOX'),
  WOLF: generate200PowersForSpecies('WOLF'),
  OWL: generate200PowersForSpecies('OWL'),
  DRAGON: generate200PowersForSpecies('DRAGON'),
  PANDA: generate200PowersForSpecies('PANDA'),
  PANTHER: generate200PowersForSpecies('PANTHER'),
};

export function getPowerUpgradeCost(currentUpgradeLevel: number): number {
  return 10 + currentUpgradeLevel * 12;
}

export function getEffectivePowerStats(
  power: AnimalPower,
  upgradeLevel = 1,
): AnimalPower & { upgradeLevel: number; maxUpgradeLevel: number; nextUpgradeCost: number | null } {
  const lvl = Math.max(1, Math.min(MAX_POWER_UPGRADE_LEVEL, upgradeLevel));
  const boost = 1 + (lvl - 1) * 0.12;
  return {
    ...power,
    upgradeLevel: lvl,
    maxUpgradeLevel: MAX_POWER_UPGRADE_LEVEL,
    powerMultiplier: power.powerMultiplier > 0 ? Number((power.powerMultiplier * boost).toFixed(2)) : 0,
    healPct: power.healPct > 0 ? Math.min(88, Math.round(power.healPct * boost)) : 0,
    shieldPct: power.shieldPct > 0 ? Math.min(94, Math.round(power.shieldPct + (lvl - 1) * 2)) : 0,
    nextUpgradeCost: lvl < MAX_POWER_UPGRADE_LEVEL ? getPowerUpgradeCost(lvl) : null,
  };
}

export function pickInitialRandomPowers(species: CompanionSpecies): string[] {
  const pool = POWERS_BY_SPECIES[species] || POWERS_BY_SPECIES.FOX;
  const starterPool = pool.slice(0, 10);
  const basics = starterPool.filter((p) => p.energyCost === 0);
  const firstBasic = basics[Math.floor(Math.random() * basics.length)];
  const rest = starterPool.filter((p) => p.id !== firstBasic.id);
  const shuffled = [...rest].sort(() => Math.random() - 0.5);
  return [firstBasic.id, shuffled[0].id, shuffled[1].id];
}

export interface BossArchetype {
  key: string;
  name: string;
  sprite: string;
  aura: string;
  attackName: string;
  projectile: string;
}

export const BOSS_ARCHETYPES: BossArchetype[] = [
  { key: 'procrastination_fog', name: 'Niebla de Procrastinación', sprite: '👾', aura: '#8b5cf6', attackName: 'Nube de Excusas', projectile: '🌫️' },
  { key: 'anxiety_echo', name: 'Eco de Ansiedad', sprite: '👻', aura: '#06b6d4', attackName: 'Espiral de Dudas', projectile: '🌀' },
  { key: 'fatigue_shadow', name: 'Sombra del Cansancio', sprite: '🦇', aura: '#64748b', attackName: 'Peso Nocturno', projectile: '🌑' },
  { key: 'distraction_golem', name: 'Gólem de la Distracción', sprite: '🤖', aura: '#f59e0b', attackName: 'Lluvia de Alertas', projectile: '📱' },
  { key: 'stress_wraith', name: 'Espectro del Estrés', sprite: '💀', aura: '#ef4444', attackName: 'Descarga Tensa', projectile: '⚡' },
  { key: 'thought_storm', name: 'Tormenta de Pensamientos', sprite: '👹', aura: '#ec4899', attackName: 'Trueno Mental', projectile: '⛈️' },
  { key: 'broken_routine_dragon', name: 'Dragón de la Rutina Rota', sprite: '🐲', aura: '#f97316', attackName: 'Llama del Caos', projectile: '🔥' },
  { key: 'doubt_hydra', name: 'Hidra de la Indecisión', sprite: '🐍', aura: '#10b981', attackName: 'Veneno de Dudas', projectile: '🧪' },
  { key: 'insomnia_titan', name: 'Titán del Insomnio', sprite: '👁️', aura: '#6366f1', attackName: 'Vigilia Eterna', projectile: '🌙' },
  { key: 'perfection_knight', name: 'Caballero del Perfeccionismo', sprite: '🛡️', aura: '#eab308', attackName: 'Juicio Implacable', projectile: '⚔️' },
  { key: 'apathy_ice', name: 'Coloso de la Apatía', sprite: '🧊', aura: '#38bdf8', attackName: 'Aliento Gélido', projectile: '❄️' },
  { key: 'rush_demon', name: 'Demonio de las Prisas', sprite: '😈', aura: '#f43f5e', attackName: 'Reloj Desbocado', projectile: '⏰' },
  { key: 'noise_kraken', name: 'Kraken del Ruido Mental', sprite: '🐙', aura: '#a855f7', attackName: 'Tentáculo de Estrés', projectile: '🌊' },
  { key: 'guilt_specter', name: 'Espectro de la Culpa', sprite: '🫥', aura: '#94a3b8', attackName: 'Eco del Pasado', projectile: '⛓️' },
  { key: 'burnout_phoenix', name: 'Fénix del Agotamiento', sprite: '🦅', aura: '#ea580c', attackName: 'Ceniza Ardiente', projectile: '☄️' },
  { key: 'chaos_spider', name: 'Tejedora del Desorden', sprite: '🕷️', aura: '#be123c', attackName: 'Red de Pendientes', projectile: '🕸️' },
];

export interface ActiveBoss {
  encounterId: string;
  key: string;
  name: string;
  sprite: string;
  aura: string;
  attackName: string;
  projectile: string;
  level: number;
  maxHp: number;
  minAtk: number;
  maxAtk: number;
  critPct: number;
}

const getTierPrefix = (level: number): string => {
  if (level >= 850) return 'Deidad';
  if (level >= 600) return 'Emperador';
  if (level >= 350) return 'Titán';
  if (level >= 150) return 'Señor';
  if (level >= 50) return 'Coloso';
  if (level >= 15) return 'Guardián';
  return '';
};

export function generateRandomBoss(level: number, defeatedKeys: string[] = []): ActiveBoss {
  const recentSet = new Set(defeatedKeys.slice(-12));
  const candidates = BOSS_ARCHETYPES.filter((b) => !recentSet.has(b.key));
  const pool = candidates.length > 0 ? candidates : BOSS_ARCHETYPES;
  const archetype = pool[Math.floor(Math.random() * pool.length)];

  const randHp = 0.88 + Math.random() * 0.3;
  const randAtk = 0.88 + Math.random() * 0.3;
  const hardTier = Math.max(0, level - 3);

  const baseHp = 65 + level * 22 + hardTier * 30 + Math.pow(hardTier, 1.38) * 9;
  const maxHp = Math.round(baseHp * randHp);

  const baseMinAtk = 7 + level * 1.85 + hardTier * 2.8;
  const minAtk = Math.max(6, Math.round(baseMinAtk * randAtk));
  const maxAtk = Math.round(minAtk * 1.3) + 5;
  const critPct = Math.min(50, 9 + Math.floor(level / 20) + Math.floor(Math.random() * 6));

  const prefix = getTierPrefix(level);
  const displayName = prefix ? `${prefix} · ${archetype.name}` : archetype.name;

  return {
    encounterId: `boss_lv${level}_${archetype.key}_${Date.now()}`,
    key: archetype.key,
    name: displayName,
    sprite: archetype.sprite,
    aura: archetype.aura,
    attackName: archetype.attackName,
    projectile: archetype.projectile,
    level,
    maxHp,
    minAtk,
    maxAtk,
    critPct,
  };
}

export function getBattleChargesForLevel(level: number): number {
  return Math.min(6, 2 + Math.floor(level / 100));
}

export function rollActivityBattleCharges(points: number): number {
  const r = Math.random();
  if (points <= 2) return 0;
  if (points <= 5) return r < 0.7 ? 0 : 1;
  if (points <= 8) return r < 0.45 ? 0 : 1;
  if (r < 0.25) return 0;
  if (r < 0.8) return 1;
  return 2;
}

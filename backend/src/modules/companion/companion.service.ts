import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  isActivityDueOnDate,
  nextDateForWeekday,
  todayDateString,
  yesterdayDateString,
} from '../../common/utils/date.util';
import { ActivityCompletionEntity } from '../../entities/activity-completion.entity';
import { ActivityEntity } from '../../entities/activity.entity';
import { CompanionGearEntity } from '../../entities/companion-gear.entity';
import { CompanionEntity, CompanionSpecies } from '../../entities/companion.entity';
import { TherapySessionEntity } from '../../entities/therapy-session.entity';
import { UserEntity, UserRole } from '../../entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import {
  ActiveBoss,
  BOSSES_PER_LEVEL,
  generateRandomBoss,
  getBattleChargesForLevel,
  getEffectivePowerStats,
  getPowerUpgradeCost,
  MAX_LEVEL,
  MAX_POWER_UPGRADE_LEVEL,
  pickInitialRandomPowers,
  POWERS_BY_SPECIES,
  rollActivityBattleCharges,
} from './powers.catalog';
import {
  getEffectiveWeaponStats,
  getWeaponUpgradeCost,
  MAX_EQUIPPED_WEAPONS,
  MAX_WEAPON_UPGRADE_LEVEL,
  WEAPONS_CATALOG,
} from './weapons.catalog';

export { MAX_LEVEL };

export function getLevelMetadata(level: number): {
  stage: string;
  stageLabel: string;
  title: string;
  attackPower: number;
} {
  const attackPower = 12 + Math.floor(level * 2.4);
  if (level >= 1000) {
    return { stage: 'LEGEND', stageLabel: 'Leyenda del Milenio (Nv. 1000)', title: 'Campeón Supremo', attackPower };
  }
  if (level >= 500) {
    return { stage: 'LEGEND', stageLabel: 'Leyenda Mítica', title: 'Soberano de los Hábitos', attackPower };
  }
  if (level >= 200) {
    return { stage: 'MASTER', stageLabel: 'Gran Maestro', title: 'Sabio Inquebrantable', attackPower };
  }
  if (level >= 75) {
    return { stage: 'GUARDIAN', stageLabel: 'Guardián', title: 'Protector de la Rutina', attackPower };
  }
  if (level >= 25) {
    return { stage: 'ADULT', stageLabel: 'Adulto', title: 'Compañero Fuerte', attackPower };
  }
  if (level >= 8) {
    return { stage: 'YOUNG', stageLabel: 'Joven', title: 'Explorador Constante', attackPower };
  }
  return { stage: 'BABY', stageLabel: 'Cría', title: 'Aprendiz de Hábitos', attackPower };
}

@Injectable()
export class CompanionService {
  constructor(
    @InjectRepository(CompanionEntity)
    private readonly companionRepo: Repository<CompanionEntity>,
    @InjectRepository(CompanionGearEntity)
    private readonly gearRepo: Repository<CompanionGearEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(ActivityEntity)
    private readonly activitiesRepo: Repository<ActivityEntity>,
    @InjectRepository(ActivityCompletionEntity)
    private readonly completionsRepo: Repository<ActivityCompletionEntity>,
    @InjectRepository(TherapySessionEntity)
    private readonly sessionsRepo: Repository<TherapySessionEntity>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async setupOnboarding(
    reqUser: { userId: string; role: UserRole },
    payload: {
      patientName?: string;
      companionName: string;
      species: CompanionSpecies;
      isWeekly: boolean;
      dayOfWeek: number;
      sessionTime: string;
      sessionDate?: string;
      modality?: 'ONLINE' | 'IN_PERSON';
    },
  ) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({
        code: 'PATIENT_ONLY',
        message: 'Solo el paciente puede configurar su compañero inicial',
      });
    }

    const species: CompanionSpecies = payload.species || 'FOX';
    const initial3 = pickInitialRandomPowers(species);

    let companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    if (!companion) {
      companion = this.companionRepo.create({
        userId: reqUser.userId,
        name: payload.companionName.trim(),
        species,
        level: 1,
        xp: 0,
        xpToNext: 1,
        totalPoints: 0,
        battleCharges: 0, // 0 batallas al comenzar (necesita actividades aprobadas)
        bonusAtkFromActivities: 0,
        bonusHpFromActivities: 0,
        unlockedPowerIds: initial3,
        powerLevels: Object.fromEntries(initial3.map((id) => [id, 1])),
        equippedPowerIds: initial3,
        currentBoss: generateRandomBoss(1, []),
        defeatedBossKeys: [],
        hp: 100,
        maxHp: 100,
        wins: 0,
        streakDays: 0,
        lastPenaltyDate: todayDateString(),
      });
    } else {
      companion.name = payload.companionName.trim();
      companion.species = species;
      companion.unlockedPowerIds = initial3;
      companion.powerLevels = Object.fromEntries(initial3.map((id) => [id, 1]));
      companion.equippedPowerIds = initial3;
      if (!companion.currentBoss) {
        companion.currentBoss = generateRandomBoss(companion.level, companion.defeatedBossKeys || []);
      }
    }
    companion = await this.companionRepo.save(companion);

    const sessionDate = payload.isWeekly
      ? nextDateForWeekday(payload.dayOfWeek, payload.sessionTime)
      : payload.sessionDate || todayDateString();

    const session = await this.sessionsRepo.save(
      this.sessionsRepo.create({
        userId: reqUser.userId,
        isWeekly: payload.isWeekly,
        dayOfWeek: payload.dayOfWeek,
        sessionTime: payload.sessionTime,
        sessionDate,
        modality: payload.modality || 'ONLINE',
      }),
    );

    const userUpdate: Partial<UserEntity> = { onboardingCompleted: true };
    if (payload.patientName && payload.patientName.trim().length >= 2) {
      userUpdate.fullName = payload.patientName.trim();
    }
    await this.usersRepo.update({ id: reqUser.userId }, userUpdate);

    return {
      companion: await this.formatCompanion(companion),
      firstSession: session,
      initialPowersGranted: initial3,
    };
  }

  async getCompanionForPatient(patientUserId: string) {
    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) {
      throw new NotFoundException({
        code: 'COMPANION_NOT_SETUP',
        message: 'El paciente aún no completa la configuración inicial de su compañero y día de sesión',
      });
    }

    const penaltyInfo = await this.applyMissedRecurringPenalties(patientUserId, companion);
    return {
      ...(await this.formatCompanion(companion)),
      penaltyAppliedToday: penaltyInfo,
    };
  }

  async applyActivityReward(patientUserId: string, pointsGain: number) {
    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) return null;

    const battleChargesEarned = rollActivityBattleCharges(pointsGain);
    const microAtkGain = pointsGain >= 8 ? 1 : 0;
    const microHpGain = pointsGain >= 5 ? 2 : pointsGain >= 3 ? 1 : 0;

    companion.totalPoints += pointsGain;
    companion.battleCharges = Math.max(0, (companion.battleCharges || 0) + battleChargesEarned);
    companion.bonusAtkFromActivities = (companion.bonusAtkFromActivities || 0) + microAtkGain;
    companion.bonusHpFromActivities = (companion.bonusHpFromActivities || 0) + microHpGain;
    companion.hp = Math.min(companion.maxHp, companion.hp + 4);

    await this.companionRepo.save(companion);
    return {
      companion: await this.formatCompanion(companion),
      pointsGain,
      battleChargesEarned,
      microAtkGain,
      microHpGain,
      leveledUp: false,
      newLevel: companion.level,
    };
  }

  async applySessionReward(patientUserId: string) {
    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) return null;

    companion.totalPoints += 25;
    companion.battleCharges = (companion.battleCharges || 0) + 1;
    companion.bonusAtkFromActivities = (companion.bonusAtkFromActivities || 0) + 1;
    companion.bonusHpFromActivities = (companion.bonusHpFromActivities || 0) + 5;
    companion.hp = Math.min(companion.maxHp, companion.hp + 25);

    await this.companionRepo.save(companion);
    return {
      companion: await this.formatCompanion(companion),
      pointsGain: 25,
      battleChargesEarned: 1,
      hpHeal: 25,
    };
  }

  async recordBossVictory(patientUserId: string, boss: ActiveBoss) {
    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) return null;

    const prevLevel = companion.level;
    const unlockedSet = new Set<string>(companion.unlockedPowerIds || []);

    companion.battleCharges = Math.max(0, (companion.battleCharges || 1) - 1);
    companion.wins += 1;
    companion.streakDays += 1;
    companion.totalPoints += 18 + Math.min(companion.level, 50);
    companion.bossesDefeatedInLevel = (companion.bossesDefeatedInLevel || 0) + 1;

    let leveledUp = false;
    if (companion.bossesDefeatedInLevel >= BOSSES_PER_LEVEL && companion.level < MAX_LEVEL) {
      companion.bossesDefeatedInLevel = 0;
      companion.level += 1;
      leveledUp = true;
      companion.maxHp = 100 + (companion.level - 1) * 6;
      companion.hp = companion.maxHp;
      companion.battleCharges += getBattleChargesForLevel(companion.level);
    }

    const defeated = Array.isArray(companion.defeatedBossKeys) ? [...companion.defeatedBossKeys] : [];
    defeated.push(boss.key);
    companion.defeatedBossKeys = defeated.slice(-40);
    companion.currentBoss = generateRandomBoss(companion.level, companion.defeatedBossKeys);

    // Desbloquear nuevos poderes del nivel alcanzado
    const speciesPowers = POWERS_BY_SPECIES[companion.species] || POWERS_BY_SPECIES.FOX;
    const newlyUnlockedPowers = speciesPowers.filter(
      (p) => p.unlockLevel <= companion.level && !unlockedSet.has(p.id),
    );
    const levelsMap = { ...(companion.powerLevels || {}) };
    const equipped = Array.isArray(companion.equippedPowerIds) ? [...companion.equippedPowerIds] : [];

    for (const p of newlyUnlockedPowers) {
      unlockedSet.add(p.id);
      if (!levelsMap[p.id]) levelsMap[p.id] = 1;
      if (equipped.length < 4 && !equipped.includes(p.id)) {
        equipped.push(p.id);
      }
    }
    companion.unlockedPowerIds = Array.from(unlockedSet);
    companion.powerLevels = levelsMap;
    companion.equippedPowerIds = equipped;

    await this.companionRepo.save(companion);
    return {
      companion: await this.formatCompanion(companion),
      leveledUp,
      previousLevel: prevLevel,
      newLevel: companion.level,
      reachedMaxLevel: companion.level >= MAX_LEVEL,
      newlyUnlockedPowers,
      nextBoss: companion.currentBoss,
    };
  }

  async recordBossDefeat(patientUserId: string) {
    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) return null;

    companion.battleCharges = Math.max(0, (companion.battleCharges || 1) - 1);
    companion.totalPoints += 3;
    companion.hp = Math.max(20, Math.round(companion.maxHp * 0.6));
    await this.companionRepo.save(companion);

    return {
      companion: await this.formatCompanion(companion),
      leveledUp: false,
      previousLevel: companion.level,
      newLevel: companion.level,
      newlyUnlockedPowers: [],
      nextBoss: companion.currentBoss,
    };
  }

  // --- Poderes: equipar (máx 4) y mejorar con puntos ---
  async equipPowers(reqUser: { userId: string; role: UserRole }, powerIds: string[]) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({ code: 'PATIENT_ONLY', message: 'Solo el paciente puede equipar poderes' });
    }
    const uniqueIds = Array.from(new Set(powerIds || []));
    if (uniqueIds.length < 1 || uniqueIds.length > 4) {
      throw new BadRequestException({ code: 'INVALID_POWERS_COUNT', message: 'Debes equipar entre 1 y 4 poderes activos' });
    }
    const companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    if (!companion) throw new NotFoundException({ code: 'COMPANION_NOT_SETUP', message: 'Compañero no encontrado' });

    const unlocked = new Set(companion.unlockedPowerIds || []);
    for (const id of uniqueIds) {
      if (!unlocked.has(id)) {
        throw new BadRequestException({ code: 'POWER_LOCKED', message: `El poder "${id}" no está desbloqueado aún` });
      }
    }
    companion.equippedPowerIds = uniqueIds;
    await this.companionRepo.save(companion);
    return this.formatCompanion(companion);
  }

  async upgradePower(reqUser: { userId: string; role: UserRole }, powerId: string) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({ code: 'PATIENT_ONLY', message: 'Solo el paciente puede mejorar poderes' });
    }
    const companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    if (!companion) throw new NotFoundException({ code: 'COMPANION_NOT_SETUP', message: 'Compañero no encontrado' });

    if (!(companion.unlockedPowerIds || []).includes(powerId)) {
      throw new BadRequestException({ code: 'POWER_LOCKED', message: 'Este poder aún no está desbloqueado' });
    }
    const levels = { ...(companion.powerLevels || {}) };
    const currentLvl = levels[powerId] || 1;
    if (currentLvl >= MAX_POWER_UPGRADE_LEVEL) {
      throw new BadRequestException({ code: 'POWER_MAXED', message: 'Este poder ya está en su nivel máximo (Nv. 5)' });
    }
    const cost = getPowerUpgradeCost(currentLvl);
    if (companion.totalPoints < cost) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_POINTS',
        message: `Necesitas ${cost} puntos para mejorar este poder (tienes ${companion.totalPoints} pts)`,
      });
    }

    companion.totalPoints -= cost;
    levels[powerId] = currentLvl + 1;
    companion.powerLevels = levels;
    await this.companionRepo.save(companion);
    return this.formatCompanion(companion);
  }

  // --- Armas: desbloquear (usuario), enviar (psicóloga con validación de nivel), equipar máx 4, mejorar con puntos ---
  async unlockUserWeapon(reqUser: { userId: string; role: UserRole }, weaponKey: string) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({ code: 'PATIENT_ONLY', message: 'Solo el paciente puede desbloquear armas de usuario' });
    }
    const def = WEAPONS_CATALOG.find((w) => w.key === weaponKey && w.source === 'USER');
    if (!def) {
      throw new NotFoundException({ code: 'WEAPON_NOT_FOUND', message: 'Arma no disponible para desbloqueo de usuario' });
    }
    const companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    if (!companion) throw new NotFoundException({ code: 'COMPANION_NOT_SETUP', message: 'Compañero no encontrado' });

    if (companion.level < def.minLevel) {
      throw new BadRequestException({
        code: 'LEVEL_TOO_LOW',
        message: `Necesitas Nivel ${def.minLevel} para desbloquear ${def.name} (eres Nivel ${companion.level})`,
      });
    }
    const existing = await this.gearRepo.findOne({ where: { userId: reqUser.userId, weaponKey } });
    if (existing) {
      throw new ConflictException({ code: 'WEAPON_ALREADY_OWNED', message: 'Ya tienes esta arma desbloqueada' });
    }
    if (companion.totalPoints < def.unlockCostPoints) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_POINTS',
        message: `Necesitas ${def.unlockCostPoints} puntos para desbloquear ${def.name} (tienes ${companion.totalPoints} pts)`,
      });
    }

    companion.totalPoints -= def.unlockCostPoints;
    await this.companionRepo.save(companion);

    const equippedCount = await this.gearRepo.count({ where: { userId: reqUser.userId, equipped: true } });
    await this.gearRepo.save(
      this.gearRepo.create({
        userId: reqUser.userId,
        weaponKey: def.key,
        source: 'USER',
        minLevel: def.minLevel,
        upgradeLevel: 1,
        name: def.name,
        icon: def.icon,
        bonusAttack: def.bonusAttack,
        bonusHp: def.bonusHp,
        bonusCritPct: def.bonusCritPct,
        note: def.description,
        equipped: equippedCount < MAX_EQUIPPED_WEAPONS,
        grantedBy: 'desbloqueo',
      }),
    );

    return this.formatCompanion(companion);
  }

  async grantGearByPsychologist(
    reqUser: { username: string; role: UserRole },
    patientUserId: string,
    payload: { weaponKey: string; note?: string },
  ) {
    if (reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede enviar armas especiales al animal',
      });
    }
    const def = WEAPONS_CATALOG.find((w) => w.key === payload.weaponKey && w.source === 'PSYCHOLOGIST');
    if (!def) {
      throw new NotFoundException({ code: 'WEAPON_NOT_FOUND', message: 'Arma exclusiva de psicóloga no encontrada' });
    }

    const companion = await this.companionRepo.findOne({ where: { userId: patientUserId } });
    if (!companion) {
      throw new NotFoundException({ code: 'COMPANION_NOT_SETUP', message: 'El paciente aún no crea su animal' });
    }

    // Validación estricta: la psicóloga solo puede enviar armas acordes al nivel actual del paciente
    if (def.minLevel > companion.level) {
      throw new BadRequestException({
        code: 'WEAPON_LEVEL_RESTRICTED',
        message: `No puedes enviar "${def.name}" (requiere Nivel ${def.minLevel}) porque el paciente es Nivel ${companion.level}.`,
      });
    }

    const already = await this.gearRepo.findOne({ where: { userId: patientUserId, weaponKey: def.key } });
    if (already) {
      throw new ConflictException({ code: 'WEAPON_ALREADY_OWNED', message: `El paciente ya posee "${def.name}"` });
    }

    const equippedCount = await this.gearRepo.count({ where: { userId: patientUserId, equipped: true } });
    const gear = await this.gearRepo.save(
      this.gearRepo.create({
        userId: patientUserId,
        weaponKey: def.key,
        source: 'PSYCHOLOGIST',
        minLevel: def.minLevel,
        upgradeLevel: 1,
        name: def.name,
        icon: def.icon,
        bonusAttack: def.bonusAttack,
        bonusHp: def.bonusHp,
        bonusCritPct: def.bonusCritPct,
        note: (payload.note || def.description).trim(),
        equipped: equippedCount < MAX_EQUIPPED_WEAPONS,
        grantedBy: reqUser.username,
      }),
    );

    await this.notificationsService.notifyByScope({
      scope: 'PATIENT',
      patientUserId,
      title: `🎁 ¡Tu psicóloga te envió un arma!`,
      body: `${def.icon} ${def.name} (+${def.bonusAttack} ATK, +${def.bonusHp} HP)`,
      url: '/arsenal',
    });

    return gear;
  }

  async toggleEquipWeapon(reqUser: { userId: string; role: UserRole }, gearId: string, equipped: boolean) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({ code: 'PATIENT_ONLY', message: 'Solo el paciente puede equipar o quitar armas' });
    }
    const gear = await this.gearRepo.findOne({ where: { id: gearId, userId: reqUser.userId } });
    if (!gear) throw new NotFoundException({ code: 'GEAR_NOT_FOUND', message: 'Arma no encontrada' });

    if (equipped && !gear.equipped) {
      const count = await this.gearRepo.count({ where: { userId: reqUser.userId, equipped: true } });
      if (count >= MAX_EQUIPPED_WEAPONS) {
        throw new BadRequestException({
          code: 'MAX_WEAPONS_EQUIPPED',
          message: `Solo puedes equipar hasta ${MAX_EQUIPPED_WEAPONS} armas a la vez. Desequipa una primero.`,
        });
      }
    }
    gear.equipped = equipped;
    await this.gearRepo.save(gear);

    const companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    return this.formatCompanion(companion!);
  }

  async upgradeWeapon(reqUser: { userId: string; role: UserRole }, gearId: string) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({ code: 'PATIENT_ONLY', message: 'Solo el paciente puede mejorar armas' });
    }
    const gear = await this.gearRepo.findOne({ where: { id: gearId, userId: reqUser.userId } });
    if (!gear) throw new NotFoundException({ code: 'GEAR_NOT_FOUND', message: 'Arma no encontrada' });
    if (gear.upgradeLevel >= MAX_WEAPON_UPGRADE_LEVEL) {
      throw new BadRequestException({ code: 'WEAPON_MAXED', message: 'Esta arma ya está en nivel máximo (Nv. 5)' });
    }
    const companion = await this.companionRepo.findOne({ where: { userId: reqUser.userId } });
    if (!companion) throw new NotFoundException({ code: 'COMPANION_NOT_SETUP', message: 'Compañero no encontrado' });

    const cost = getWeaponUpgradeCost(gear.upgradeLevel);
    if (companion.totalPoints < cost) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_POINTS',
        message: `Necesitas ${cost} puntos para mejorar ${gear.name} (tienes ${companion.totalPoints} pts)`,
      });
    }

    companion.totalPoints -= cost;
    gear.upgradeLevel += 1;
    await this.companionRepo.save(companion);
    await this.gearRepo.save(gear);
    return this.formatCompanion(companion);
  }

  async removeGear(reqUser: { role: UserRole }, patientUserId: string, gearId: string) {
    if (reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({ code: 'PSYCHOLOGIST_ONLY', message: 'Solo la psicóloga puede retirar armas' });
    }
    const gear = await this.gearRepo.findOne({ where: { id: gearId, userId: patientUserId } });
    if (!gear) throw new NotFoundException({ code: 'GEAR_NOT_FOUND', message: 'Arma no encontrada' });
    await this.gearRepo.remove(gear);
    return { id: gearId, deleted: true };
  }

  private async applyMissedRecurringPenalties(userId: string, companion: CompanionEntity) {
    const today = todayDateString();
    if (companion.lastPenaltyDate === today) return { missedCount: 0, hpLost: 0 };

    const yesterday = yesterdayDateString();
    const activities = await this.activitiesRepo.find({
      where: { userId, active: true, isRecurring: true, approvalStatus: 'APPROVED' },
    });
    const dueYesterday = activities.filter((a) => isActivityDueOnDate(a, yesterday));

    let missedCount = 0;
    if (dueYesterday.length > 0) {
      const completions = await this.completionsRepo.find({ where: { userId, completedDate: yesterday } });
      const completedIds = new Set(completions.map((c) => c.activityId));
      missedCount = dueYesterday.filter((a) => !completedIds.has(a.id)).length;
    }

    const hpLost = missedCount * 15;
    if (hpLost > 0) {
      companion.hp = Math.max(10, companion.hp - hpLost);
      companion.streakDays = 0;
    }
    companion.lastPenaltyDate = today;
    await this.companionRepo.save(companion);
    return { missedCount, hpLost };
  }

  async formatCompanion(c: CompanionEntity) {
    let dirty = false;
    if (!c.currentBoss) {
      c.currentBoss = generateRandomBoss(c.level, c.defeatedBossKeys || []);
      dirty = true;
    }
    if (!Array.isArray(c.unlockedPowerIds) || c.unlockedPowerIds.length === 0) {
      const init = pickInitialRandomPowers(c.species);
      c.unlockedPowerIds = init;
      c.equippedPowerIds = init;
      c.powerLevels = Object.fromEntries(init.map((id) => [id, 1]));
      dirty = true;
    }
    if (dirty) await this.companionRepo.save(c);

    const today = todayDateString();
    const todayCompletions = await this.completionsRepo.find({ where: { userId: c.userId, completedDate: today } });
    const todayPoints = todayCompletions.reduce((sum, item) => sum + item.randomScore, 0);
    const meta = getLevelMetadata(c.level);

    const ownedGear = await this.gearRepo.find({
      where: { userId: c.userId },
      order: { createdAt: 'DESC' },
    });
    const ownedByKey = new Map(ownedGear.map((g) => [g.weaponKey, g]));

    const formattedOwnedGear = ownedGear.map((g) => {
      const eff = getEffectiveWeaponStats(g, g.upgradeLevel);
      return {
        ...g,
        effectiveAttack: eff.bonusAttack,
        effectiveHp: eff.bonusHp,
        effectiveCritPct: eff.bonusCritPct,
        nextUpgradeCost: eff.nextUpgradeCost,
      };
    });

    const equippedGear = formattedOwnedGear.filter((g) => g.equipped).slice(0, MAX_EQUIPPED_WEAPONS);
    const gearAttackBonus = equippedGear.reduce((s, g) => s + g.effectiveAttack, 0);
    const gearHpBonus = equippedGear.reduce((s, g) => s + g.effectiveHp, 0);
    const gearCritBonus = Math.min(60, equippedGear.reduce((s, g) => s + g.effectiveCritPct, 0));

    const actAtk = c.bonusAtkFromActivities || 0;
    const actHp = c.bonusHpFromActivities || 0;
    const effectiveMaxHp = c.maxHp + actHp + gearHpBonus;
    const effectiveHp = Math.min(effectiveMaxHp, c.hp + actHp + gearHpBonus);

    const unlockedSet = new Set(c.unlockedPowerIds || []);
    const levelsMap = c.powerLevels || {};
    const speciesPowers = POWERS_BY_SPECIES[c.species] || POWERS_BY_SPECIES.FOX;

    const allPowers = speciesPowers.map((p) => {
      const unlocked = unlockedSet.has(p.id) || p.unlockLevel <= c.level;
      const eff = getEffectivePowerStats(p, levelsMap[p.id] || 1);
      return {
        ...eff,
        unlocked,
        equipped: (c.equippedPowerIds || []).includes(p.id),
      };
    });

    const equippedPowers = (c.equippedPowerIds || [])
      .map((id) => allPowers.find((p) => p.id === id && p.unlocked))
      .filter(Boolean);

    const weaponsCatalog = WEAPONS_CATALOG.map((w) => {
      const owned = ownedByKey.get(w.key);
      const eff = getEffectiveWeaponStats(w, owned?.upgradeLevel || 1);
      return {
        ...w,
        owned: Boolean(owned),
        gearId: owned?.id || null,
        equipped: Boolean(owned?.equipped),
        upgradeLevel: owned?.upgradeLevel || 1,
        effectiveAttack: eff.bonusAttack,
        effectiveHp: eff.bonusHp,
        effectiveCritPct: eff.bonusCritPct,
        nextUpgradeCost: owned ? eff.nextUpgradeCost : null,
        canUnlock: w.source === 'USER' && !owned && c.level >= w.minLevel && c.totalPoints >= w.unlockCostPoints,
        canPsychologistGrant: w.source === 'PSYCHOLOGIST' && !owned && c.level >= w.minLevel,
      };
    });

    return {
      id: c.id,
      name: c.name,
      species: c.species,
      level: c.level,
      maxLevel: MAX_LEVEL,
      bossesDefeatedInLevel: c.bossesDefeatedInLevel || 0,
      bossesPerLevel: BOSSES_PER_LEVEL,
      stage: meta.stage,
      stageLabel: meta.stageLabel,
      levelTitle: meta.title,
      baseAttackPower: meta.attackPower,
      bonusAtkFromActivities: actAtk,
      bonusHpFromActivities: actHp,
      gearAttackBonus,
      attackPower: meta.attackPower + actAtk + gearAttackBonus,
      gearHpBonus,
      gearCritBonus,
      gear: equippedGear,
      allOwnedGear: formattedOwnedGear,
      weaponsCatalog,
      maxEquippedWeapons: MAX_EQUIPPED_WEAPONS,
      battleCharges: c.battleCharges || 0,
      currentBoss: c.currentBoss as ActiveBoss,
      allPowers,
      equippedPowers,
      equippedPowerIds: c.equippedPowerIds || [],
      unlockedPowersCount: allPowers.filter((p) => p.unlocked).length,
      totalPowersCount: allPowers.length,
      totalPoints: c.totalPoints,
      todayPoints,
      hp: effectiveHp,
      maxHp: effectiveMaxHp,
      isHurt: effectiveHp < effectiveMaxHp * 0.5,
      wins: c.wins,
      streakDays: c.streakDays,
    };
  }
}

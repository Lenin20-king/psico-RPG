import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { todayDateString } from '../../common/utils/date.util';
import { BattleLogEntity } from '../../entities/battle-log.entity';
import { UserRole } from '../../entities/user.entity';
import { ActivitiesService } from '../activities/activities.service';
import { CompanionService } from '../companion/companion.service';

@Injectable()
export class BattleService {
  constructor(
    @InjectRepository(BattleLogEntity)
    private readonly battleRepo: Repository<BattleLogEntity>,
    private readonly activitiesService: ActivitiesService,
    private readonly companionService: CompanionService,
  ) {}

  async getStatus(patientUserId: string) {
    const today = todayDateString();
    const todayActivities = await this.activitiesService.getToday(patientUserId);
    const companion = await this.companionService.getCompanionForPatient(patientUserId);
    const history = await this.battleRepo.find({
      where: { userId: patientUserId },
      order: { createdAt: 'DESC' },
      take: 15,
    });

    const boss = companion.currentBoss;
    const battleCharges = companion.battleCharges || 0;

    let lockReason: 'NONE' | 'NO_ACTIVITIES' | 'ACTIVITIES_INCOMPLETE' | 'NO_BATTLE_CHARGES' = 'NONE';
    if (todayActivities.totalCount === 0) {
      lockReason = 'NO_ACTIVITIES';
    } else if (!todayActivities.allCompletedToday) {
      lockReason = 'ACTIVITIES_INCOMPLETE';
    } else if (battleCharges <= 0) {
      lockReason = 'NO_BATTLE_CHARGES';
    }

    const canFight = lockReason === 'NONE';

    return {
      date: today,
      canFight,
      lockReason,
      completedCount: todayActivities.completedCount,
      totalCount: todayActivities.totalCount,
      battleCharges,
      boss,
      bossName: boss.name,
      bossStats: {
        maxHp: boss.maxHp,
        minAtk: boss.minAtk,
        maxAtk: boss.maxAtk,
        critPct: boss.critPct,
      },
      companion,
      history,
    };
  }

  async fight(
    reqUser: { userId: string; role: UserRole },
    payload?: { clientWon?: boolean; turns?: string[] },
  ) {
    if (reqUser.role !== UserRole.PATIENT) {
      throw new ForbiddenException({
        code: 'PATIENT_ONLY',
        message: 'Solo el paciente puede iniciar una batalla',
      });
    }

    const status = await this.getStatus(reqUser.userId);
    if (status.lockReason === 'NO_ACTIVITIES') {
      throw new BadRequestException({
        code: 'NO_ACTIVITIES',
        message: 'Necesitas tener actividades aprobadas para comenzar la batalla.',
      });
    }
    if (status.lockReason === 'ACTIVITIES_INCOMPLETE') {
      throw new BadRequestException({
        code: 'ACTIVITIES_INCOMPLETE',
        message: `Completa todas tus actividades de hoy (${status.completedCount}/${status.totalCount}) para comenzar la batalla.`,
      });
    }
    if (status.lockReason === 'NO_BATTLE_CHARGES') {
      throw new BadRequestException({
        code: 'NO_BATTLE_CHARGES',
        message: 'No tienes batallas por realizar en este momento. Completa actividades o confirma sesión para ganar peleas.',
      });
    }

    const companion = status.companion;
    const boss = status.boss;

    let won = false;
    let turns: string[] = [];

    if (typeof payload?.clientWon === 'boolean' && Array.isArray(payload?.turns) && payload.turns.length > 0) {
      won = payload.clientWon;
      turns = payload.turns.slice(-30);
    } else {
      let playerHp = companion.hp;
      let bossHp = boss.maxHp;
      const critChance = Math.min(0.75, 0.18 + (companion.gearCritBonus || 0) / 100);
      let round = 1;

      while (playerHp > 0 && bossHp > 0 && round <= 14) {
        const isCrit = Math.random() < critChance;
        const baseDmg = companion.attackPower + Math.floor(Math.random() * 11);
        const playerDmg = isCrit ? Math.round(baseDmg * 1.5) : baseDmg;
        bossHp = Math.max(0, bossHp - playerDmg);
        turns.push(
          `Turno ${round}: ${companion.name} (Nv.${companion.level}) ${isCrit ? 'asesta un CRÍTICO de' : 'ataca causando'} ${playerDmg} de daño (Jefe: ${bossHp} HP).`,
        );
        if (bossHp <= 0) break;

        const bossDmg = boss.minAtk + Math.floor(Math.random() * (boss.maxAtk - boss.minAtk + 1));
        playerHp = Math.max(0, playerHp - bossDmg);
        turns.push(
          `Turno ${round}: ${boss.name} contraataca causando ${bossDmg} de daño (${companion.name}: ${playerHp} HP).`,
        );
        round += 1;
      }
      won = bossHp <= 0;
    }

    const xpEarned = won ? 15 + Math.min(companion.level, 35) : 3;

    const battle = await this.battleRepo.save(
      this.battleRepo.create({
        userId: reqUser.userId,
        companionId: companion.id,
        battleDate: status.date,
        enemyName: boss.name,
        result: won ? 'WIN' : 'LOSS',
        xpEarned,
        turns,
      }),
    );

    const reward = won
      ? await this.companionService.recordBossVictory(reqUser.userId, boss)
      : await this.companionService.recordBossDefeat(reqUser.userId);

    return {
      battle,
      won,
      xpEarned,
      leveledUp: Boolean(reward?.leveledUp),
      newLevel: reward?.newLevel || companion.level,
      newlyUnlockedPowers: reward?.newlyUnlockedPowers || [],
      nextBoss: reward?.nextBoss || boss,
      reward,
    };
  }
}

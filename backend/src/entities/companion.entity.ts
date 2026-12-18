import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type CompanionSpecies = 'FOX' | 'WOLF' | 'OWL' | 'DRAGON' | 'PANDA' | 'PANTHER';

@Entity('companions')
export class CompanionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ length: 60 })
  name: string;

  @Column({ type: 'varchar', length: 20, default: 'FOX' })
  species: CompanionSpecies;

  @Column({ type: 'int', default: 1 })
  level: number; // Máximo 1000

  @Column({ name: 'bosses_defeated_in_level', type: 'int', default: 0 })
  bossesDefeatedInLevel: number; // 0..4 jefes derrotados para subir al siguiente nivel (4x más difícil)

  @Column({ type: 'int', default: 0 })
  xp: number;

  @Column({ name: 'xp_to_next', type: 'int', default: 20 })
  xpToNext: number;

  @Column({ name: 'total_points', type: 'int', default: 0 })
  totalPoints: number;

  @Column({ name: 'battle_charges', type: 'int', default: 0 })
  battleCharges: number; // 0 al iniciar; se ganan por actividades/sesiones/subir nivel

  @Column({ name: 'bonus_atk_activities', type: 'int', default: 0 })
  bonusAtkFromActivities: number;

  @Column({ name: 'bonus_hp_activities', type: 'int', default: 0 })
  bonusHpFromActivities: number;

  @Column({ name: 'unlocked_power_ids', type: 'jsonb', default: () => "'[]'" })
  unlockedPowerIds: string[]; // 3 al azar al iniciar + los que se desbloquean por nivel

  @Column({ name: 'power_levels', type: 'jsonb', default: () => "'{}'" })
  powerLevels: Record<string, number>; // Nivel de mejora (1..5) de cada poder

  @Column({ name: 'equipped_power_ids', type: 'jsonb', default: () => "'[]'" })
  equippedPowerIds: string[]; // Máximo 4 poderes activos

  @Column({ name: 'current_boss', type: 'jsonb', nullable: true, default: null })
  currentBoss: Record<string, any> | null; // Jefe aleatorio actual con stats aleatorias

  @Column({ name: 'defeated_boss_keys', type: 'jsonb', default: () => "'[]'" })
  defeatedBossKeys: string[]; // Jefes ya derrotados (solo 1 vez por jefe)

  @Column({ type: 'int', default: 100 })
  hp: number;

  @Column({ name: 'max_hp', type: 'int', default: 100 })
  maxHp: number;

  @Column({ type: 'int', default: 0 })
  wins: number;

  @Column({ name: 'streak_days', type: 'int', default: 0 })
  streakDays: number;

  @Column({ name: 'last_penalty_date', type: 'varchar', length: 10, nullable: true })
  lastPenaltyDate: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

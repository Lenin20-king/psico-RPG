import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type GearSource = 'USER' | 'PSYCHOLOGIST';

@Entity('companion_gear')
export class CompanionGearEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'weapon_key', type: 'varchar', length: 80, nullable: true })
  weaponKey: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PSYCHOLOGIST' })
  source: GearSource;

  @Column({ name: 'min_level', type: 'int', default: 1 })
  minLevel: number;

  @Column({ name: 'upgrade_level', type: 'int', default: 1 })
  upgradeLevel: number; // 1..5 mejorable con puntos

  @Column({ length: 100 })
  name: string;

  @Column({ length: 16, default: '🗡️' })
  icon: string;

  @Column({ name: 'bonus_attack', type: 'int', default: 10 })
  bonusAttack: number;

  @Column({ name: 'bonus_hp', type: 'int', default: 25 })
  bonusHp: number;

  @Column({ name: 'bonus_crit_pct', type: 'int', default: 8 })
  bonusCritPct: number;

  @Column({ type: 'text', default: '' })
  note: string;

  @Column({ default: false })
  equipped: boolean; // Máximo 4 armas equipadas simultáneamente

  @Column({ name: 'granted_by', type: 'varchar', length: 80, default: 'psicologa' })
  grantedBy: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

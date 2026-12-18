import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CompanionEntity } from './companion.entity';
import { UserEntity } from './user.entity';

@Entity('battle_logs')
export class BattleLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'companion_id' })
  companionId: string;

  @ManyToOne(() => CompanionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companion_id' })
  companion: CompanionEntity;

  @Column({ name: 'battle_date', type: 'varchar', length: 10 })
  battleDate: string;

  @Column({ name: 'enemy_name', length: 80 })
  enemyName: string;

  @Column({ type: 'varchar', length: 10 })
  result: 'WIN' | 'LOSS';

  @Column({ name: 'xp_earned', type: 'int', default: 0 })
  xpEarned: number;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  turns: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

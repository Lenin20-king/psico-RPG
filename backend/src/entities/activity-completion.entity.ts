import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ActivityEntity } from './activity.entity';
import { UserEntity } from './user.entity';

export type VerificationStatus = 'SELF_CHECKED' | 'APPROVED' | 'REJECTED';

@Entity('activity_completions')
export class ActivityCompletionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'activity_id' })
  activityId: string;

  @ManyToOne(() => ActivityEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity: ActivityEntity;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'completed_date', type: 'varchar', length: 10 })
  completedDate: string; // YYYY-MM-DD

  @Column({ name: 'random_score', type: 'int' })
  randomScore: number; // 0..10 aleatorio al completar

  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true })
  fileName: string | null;

  @Column({ name: 'file_url', type: 'varchar', length: 300, nullable: true })
  fileUrl: string | null;

  @Column({ name: 'verification_status', type: 'varchar', length: 20, default: 'SELF_CHECKED' })
  verificationStatus: VerificationStatus;

  @Column({ name: 'psychologist_note', type: 'text', default: '' })
  psychologistNote: string;

  @Column({ name: 'psychologist_file_name', type: 'varchar', length: 255, nullable: true })
  psychologistFileName: string | null;

  @Column({ name: 'psychologist_file_url', type: 'varchar', length: 300, nullable: true })
  psychologistFileUrl: string | null;

  @Column({ name: 'verified_by', type: 'varchar', length: 80, nullable: true })
  verifiedBy: string | null;

  @CreateDateColumn({ name: 'completed_at' })
  completedAt: Date;
}

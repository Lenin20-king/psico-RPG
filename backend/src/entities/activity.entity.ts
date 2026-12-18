import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type RecurrenceType = 'NONE' | 'DAILY' | 'WEEKLY' | 'EVERY_N_DAYS';
export type ActivitySource = 'ROUTINE' | 'PSYCHOLOGIST';
export type CompletionMode = 'PATIENT' | 'PSYCHOLOGIST_ONLY';
export type ActivityApprovalStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

@Entity('activities')
export class ActivityEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string; // Siempre el paciente dueño de la rutina

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'created_by_role', type: 'varchar', length: 20, default: 'PATIENT' })
  createdByRole: 'PATIENT' | 'PSYCHOLOGIST';

  @Column({ length: 120 })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  materials: string[];

  @Column({ name: 'assigned_date', type: 'varchar', length: 10 })
  assignedDate: string; // YYYY-MM-DD (día en que se dejó)

  @Column({ name: 'is_recurring', default: false })
  isRecurring: boolean;

  @Column({ name: 'recurrence_type', type: 'varchar', length: 20, default: 'NONE' })
  recurrenceType: RecurrenceType;

  @Column({ name: 'recurrence_days', type: 'jsonb', default: () => "'[]'" })
  recurrenceDays: number[]; // 0=Dom..6=Sáb

  @Column({ name: 'recurrence_interval', type: 'int', default: 1 })
  recurrenceInterval: number;

  @Column({ name: 'scheduled_time', type: 'varchar', length: 5, default: '09:00' })
  scheduledTime: string; // HH:mm

  @Column({ name: 'requires_file', default: false })
  requiresFile: boolean;

  @Column({ name: 'duration_minutes', type: 'int', default: 0 })
  durationMinutes: number; // 0 = sin temporizador fijo, >0 = minutos (ej. 10)

  @Column({ name: 'prep_delay_seconds', type: 'int', default: 30 })
  prepDelaySeconds: number; // segundos de espera antes de iniciar el temporizador

  @Column({ name: 'video_url', type: 'varchar', length: 500, nullable: true })
  videoUrl: string | null; // Link de YouTube o video/audio de meditación

  @Column({ name: 'completion_mode', type: 'varchar', length: 24, default: 'PATIENT' })
  completionMode: CompletionMode; // PATIENT o PSYCHOLOGIST_ONLY

  @Column({ name: 'approval_status', type: 'varchar', length: 24, default: 'APPROVED' })
  approvalStatus: ActivityApprovalStatus; // Paciente crea PENDING_APPROVAL; psicóloga aprueba

  @Column({ name: 'reward_weapon_key', type: 'varchar', length: 80, nullable: true })
  rewardWeaponKey: string | null; // Arma opcional de la psicóloga ligada a esta actividad

  @Column({ type: 'varchar', length: 20, default: 'ROUTINE' })
  source: ActivitySource;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

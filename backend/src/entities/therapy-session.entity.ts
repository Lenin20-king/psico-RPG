import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

@Entity('therapy_sessions')
export class TherapySessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'is_weekly', default: true })
  isWeekly: boolean;

  @Column({ name: 'day_of_week', type: 'int', default: 3 })
  dayOfWeek: number; // 0=Dom..6=Sáb

  @Column({ name: 'session_time', type: 'varchar', length: 5, default: '17:00' })
  sessionTime: string; // HH:mm

  @Column({ name: 'session_date', type: 'varchar', length: 10 })
  sessionDate: string; // YYYY-MM-DD

  @Column({ type: 'varchar', length: 20, default: 'ONLINE' })
  modality: 'ONLINE' | 'IN_PERSON';

  @Column({ type: 'boolean', nullable: true, default: null })
  attended: boolean | null;

  @Column({ name: 'patient_attended', type: 'boolean', default: false })
  patientAttended: boolean;

  @Column({ name: 'psychologist_attended', type: 'boolean', default: false })
  psychologistAttended: boolean;

  @Column({ name: 'reward_granted', type: 'boolean', default: false })
  rewardGranted: boolean;

  @Column({ name: 'attended_at', type: 'timestamp', nullable: true })
  attendedAt: Date | null;

  @Column({ type: 'text', default: '' })
  notes: string;

  // Negociación de cambio de horario (fecha y hora exactas)
  @Column({ name: 'reschedule_status', type: 'varchar', length: 24, default: 'NONE' })
  rescheduleStatus: 'NONE' | 'PENDING_PSYCHOLOGIST' | 'PENDING_PATIENT' | 'DENIED';

  @Column({ name: 'proposed_date', type: 'varchar', length: 10, nullable: true })
  proposedDate: string | null;

  @Column({ name: 'proposed_time', type: 'varchar', length: 5, nullable: true })
  proposedTime: string | null;

  @Column({ name: 'proposed_by_role', type: 'varchar', length: 20, nullable: true })
  proposedByRole: 'PATIENT' | 'PSYCHOLOGIST' | null;

  @Column({ name: 'reschedule_note', type: 'text', default: '' })
  rescheduleNote: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

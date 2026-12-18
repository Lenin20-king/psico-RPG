import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type NoteVisibility = 'SHARED' | 'PSYCHOLOGIST_PRIVATE';

@Entity('notes')
export class NoteEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string; // Paciente dueño del expediente

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 24, default: 'SHARED' })
  visibility: NoteVisibility;

  @Column({ name: 'created_by_role', type: 'varchar', length: 20, default: 'PATIENT' })
  createdByRole: 'PATIENT' | 'PSYCHOLOGIST';

  @Column({ name: 'patient_name_snapshot', type: 'varchar', length: 120, default: '' })
  patientNameSnapshot: string;

  @Column({ name: 'note_date', type: 'varchar', length: 10 })
  noteDate: string; // YYYY-MM-DD

  @Column({ name: 'note_time', type: 'varchar', length: 5 })
  noteTime: string; // HH:mm

  @Column({ type: 'varchar', length: 160, default: '' })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'file_name', type: 'varchar', length: 255, nullable: true })
  fileName: string | null;

  @Column({ name: 'file_url', type: 'varchar', length: 300, nullable: true })
  fileUrl: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

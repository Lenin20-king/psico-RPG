import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type QuestionStatus = 'PENDING' | 'IN_SESSION' | 'ANSWERED' | 'EXPIRED';

@Entity('psychologist_questions')
export class PsychologistQuestionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'short_code', type: 'varchar', length: 16, default: '' })
  shortCode: string; // Ej. Q-1001 para buscar fácil en historial

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'created_by_role', type: 'varchar', length: 20, default: 'PATIENT' })
  createdByRole: 'PATIENT' | 'PSYCHOLOGIST';

  @Column({ type: 'text' })
  question: string;

  @Column({ type: 'text', default: '' })
  context: string;

  @Column({ name: 'answer_note', type: 'text', default: '' })
  answerNote: string; // Nota o respuesta escrita por paciente o psicóloga

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status: QuestionStatus;

  @Column({ name: 'created_date', type: 'varchar', length: 10, default: '' })
  createdDate: string; // YYYY-MM-DD

  @Column({ name: 'answered_by', type: 'varchar', length: 60, nullable: true })
  answeredBy: string | null;

  @Column({ name: 'answered_at', type: 'timestamp', nullable: true })
  answeredAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

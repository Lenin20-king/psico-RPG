import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { nextDateForWeekday, todayDateString } from '../../common/utils/date.util';
import { SessionTopicEntity } from '../../entities/session-topic.entity';
import { TherapySessionEntity } from '../../entities/therapy-session.entity';
import { UserRole } from '../../entities/user.entity';
import { CompanionService } from '../companion/companion.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(TherapySessionEntity)
    private readonly sessionsRepo: Repository<TherapySessionEntity>,
    @InjectRepository(SessionTopicEntity)
    private readonly topicsRepo: Repository<SessionTopicEntity>,
    private readonly companionService: CompanionService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async list(patientUserId: string) {
    const sessions = await this.sessionsRepo.find({
      where: { userId: patientUserId },
      order: { sessionDate: 'DESC', sessionTime: 'DESC' },
    });

    const today = todayDateString();
    const now = new Date();

    const pending = sessions
      .filter((s) => !s.rewardGranted && s.attended !== false)
      .sort((a, b) =>
        `${a.sessionDate}T${a.sessionTime}`.localeCompare(`${b.sessionDate}T${b.sessionTime}`),
      );

    const nextSession = pending[0] || null;
    let isReminderActive = false;
    let reminderMessage = '';

    if (nextSession) {
      const [y, m, d] = nextSession.sessionDate.split('-').map(Number);
      const [hh, mm] = nextSession.sessionTime.split(':').map(Number);
      const sessionDt = new Date(y, m - 1, d, hh, mm, 0);
      const diffMinutes = Math.round((sessionDt.getTime() - now.getTime()) / 60000);

      if (nextSession.sessionDate === today && diffMinutes <= 60 && diffMinutes >= -180) {
        isReminderActive = true;
        reminderMessage =
          diffMinutes > 0
            ? `Tu sesión con la psicóloga empieza en ${diffMinutes} min (${nextSession.sessionTime}).`
            : `¡Ya es hora de tu sesión (${nextSession.sessionTime})! Ambos deben marcar "Asistió" para dar los puntos.`;
      } else if (nextSession.sessionDate < today) {
        isReminderActive = true;
        reminderMessage = `Sesión pendiente del ${nextSession.sessionDate} (${nextSession.sessionTime}). Confirmen asistencia ambos.`;
      }
    }

    return { nextSession, isReminderActive, reminderMessage, sessions };
  }

  async schedule(
    patientUserId: string,
    dto: {
      isWeekly: boolean;
      dayOfWeek: number;
      sessionTime: string;
      sessionDate?: string;
      modality?: 'ONLINE' | 'IN_PERSON';
      notes?: string;
    },
  ) {
    const sessionDate = dto.isWeekly
      ? nextDateForWeekday(dto.dayOfWeek, dto.sessionTime)
      : dto.sessionDate || todayDateString();

    return this.sessionsRepo.save(
      this.sessionsRepo.create({
        userId: patientUserId,
        isWeekly: dto.isWeekly,
        dayOfWeek: dto.dayOfWeek,
        sessionTime: dto.sessionTime,
        sessionDate,
        modality: dto.modality || 'ONLINE',
        notes: (dto.notes || '').trim(),
      }),
    );
  }

  async requestReschedule(
    reqUser: { role: UserRole },
    patientUserId: string,
    sessionId: string,
    dto: { proposedDate: string; proposedTime: string; note?: string },
  ) {
    const session = await this.sessionsRepo.findOne({ where: { id: sessionId, userId: patientUserId } });
    if (!session) throw new NotFoundException({ code: 'SESSION_NOT_FOUND', message: 'La sesión no existe' });

    const isPatient = reqUser.role === UserRole.PATIENT;
    session.proposedDate = dto.proposedDate;
    session.proposedTime = dto.proposedTime;
    session.proposedByRole = reqUser.role;
    session.rescheduleNote = (dto.note || '').trim();
    session.rescheduleStatus = isPatient ? 'PENDING_PSYCHOLOGIST' : 'PENDING_PATIENT';
    await this.sessionsRepo.save(session);

    await this.notificationsService.notifyByScope({
      scope: isPatient ? 'PSYCHOLOGIST' : 'PATIENT',
      patientUserId,
      title: isPatient ? '🗓️ El paciente pide cambio de sesión' : '🗓️ Tu psicóloga propone nuevo horario',
      body: `Propuesta: ${dto.proposedDate} a las ${dto.proposedTime}`,
      url: '/therapy',
    });

    return session;
  }

  async respondReschedule(
    reqUser: { role: UserRole },
    patientUserId: string,
    sessionId: string,
    dto: { decision: 'ACCEPT' | 'DENY' | 'COUNTER'; proposedDate?: string; proposedTime?: string; note?: string },
  ) {
    const session = await this.sessionsRepo.findOne({ where: { id: sessionId, userId: patientUserId } });
    if (!session) throw new NotFoundException({ code: 'SESSION_NOT_FOUND', message: 'La sesión no existe' });

    if (dto.decision === 'ACCEPT') {
      if (!session.proposedDate || !session.proposedTime) {
        throw new BadRequestException({ code: 'NO_PROPOSAL', message: 'No hay propuesta de cambio pendiente' });
      }
      session.sessionDate = session.proposedDate;
      session.sessionTime = session.proposedTime;
      const [y, m, d] = session.sessionDate.split('-').map(Number);
      session.dayOfWeek = new Date(y, m - 1, d).getDay();
      session.rescheduleStatus = 'NONE';
      session.proposedDate = null;
      session.proposedTime = null;
      session.proposedByRole = null;
      session.rescheduleNote = (dto.note || '').trim();
      await this.sessionsRepo.save(session);

      await this.notificationsService.notifyByScope({
        scope: 'BOTH',
        patientUserId,
        title: '✅ Nuevo horario de sesión confirmado',
        body: `Cita confirmada para el ${session.sessionDate} a las ${session.sessionTime}`,
        url: '/therapy',
      });
      return session;
    }

    if (dto.decision === 'DENY') {
      session.rescheduleStatus = 'DENIED';
      session.rescheduleNote = (dto.note || 'Horario no disponible').trim();
      await this.sessionsRepo.save(session);

      await this.notificationsService.notifyByScope({
        scope: reqUser.role === UserRole.PSYCHOLOGIST ? 'PATIENT' : 'PSYCHOLOGIST',
        patientUserId,
        title: '❌ Cambio de horario denegado',
        body: session.rescheduleNote || 'La propuesta fue denegada. Puedes proponer otro horario.',
        url: '/therapy',
      });
      return session;
    }

    // COUNTER: proponer un nuevo horario hasta que ambos estén satisfechos
    if (!dto.proposedDate || !dto.proposedTime) {
      throw new BadRequestException({
        code: 'PROPOSAL_REQUIRED',
        message: 'Debes indicar la nueva fecha exacta y hora para contraproponer',
      });
    }
    return this.requestReschedule(reqUser, patientUserId, sessionId, {
      proposedDate: dto.proposedDate,
      proposedTime: dto.proposedTime,
      note: dto.note,
    });
  }

  async markAttendance(
    reqUser: { role: UserRole },
    patientUserId: string,
    sessionId: string,
    attended: boolean,
    notes?: string,
  ) {
    const session = await this.sessionsRepo.findOne({ where: { id: sessionId, userId: patientUserId } });
    if (!session) throw new NotFoundException({ code: 'SESSION_NOT_FOUND', message: 'La sesión no existe' });

    if (reqUser.role === UserRole.PATIENT) {
      session.patientAttended = attended;
    } else if (reqUser.role === UserRole.PSYCHOLOGIST) {
      session.psychologistAttended = attended;
    }
    if (notes !== undefined && notes.trim()) session.notes = notes.trim();

    let reward = null;
    let bothConfirmed = false;

    if (!attended) {
      session.attended = false;
      session.attendedAt = new Date();
    } else if (session.patientAttended && session.psychologistAttended) {
      bothConfirmed = true;
      session.attended = true;
      session.attendedAt = new Date();
      if (!session.rewardGranted) {
        session.rewardGranted = true;
        reward = await this.companionService.applySessionReward(patientUserId);
      }
      await this.notificationsService.notifyByScope({
        scope: 'BOTH',
        patientUserId,
        title: '🎉 Asistencia confirmada por ambos',
        body: 'Se otorgaron +25 pts, +25 HP y +1 pelea disponible.',
        url: '/therapy',
      });
    }

    await this.sessionsRepo.save(session);

    let nextScheduled: TherapySessionEntity | null = null;
    if (session.isWeekly && (bothConfirmed || !attended)) {
      const [y, m, d] = session.sessionDate.split('-').map(Number);
      const next = new Date(y, m - 1, d);
      next.setDate(next.getDate() + 7);
      const nextDateStr = todayDateString(next);
      const exists = await this.sessionsRepo.findOne({
        where: { userId: patientUserId, sessionDate: nextDateStr, sessionTime: session.sessionTime },
      });
      if (!exists) {
        nextScheduled = await this.sessionsRepo.save(
          this.sessionsRepo.create({
            userId: patientUserId,
            isWeekly: true,
            dayOfWeek: session.dayOfWeek,
            sessionTime: session.sessionTime,
            sessionDate: nextDateStr,
            modality: session.modality,
          }),
        );
      }
    }

    return { session, bothConfirmed, reward, nextScheduled };
  }

  private ensurePsychologist(role: UserRole) {
    if (role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'La sección de temas de consulta es privada y solo la psicóloga puede verla',
      });
    }
  }

  async listTopics(role: UserRole, patientUserId: string) {
    this.ensurePsychologist(role);
    return this.topicsRepo.find({ where: { userId: patientUserId }, order: { createdAt: 'DESC' } });
  }

  async createTopic(role: UserRole, patientUserId: string, title: string, notes = '') {
    this.ensurePsychologist(role);
    return this.topicsRepo.save(
      this.topicsRepo.create({ userId: patientUserId, title: title.trim(), notes: (notes || '').trim(), status: 'PENDING' }),
    );
  }

  async updateTopic(role: UserRole, patientUserId: string, topicId: string, status: 'PENDING' | 'COVERED') {
    this.ensurePsychologist(role);
    const topic = await this.topicsRepo.findOne({ where: { id: topicId, userId: patientUserId } });
    if (!topic) throw new NotFoundException({ code: 'TOPIC_NOT_FOUND', message: 'Tema no encontrado' });
    topic.status = status;
    return this.topicsRepo.save(topic);
  }

  async removeTopic(role: UserRole, patientUserId: string, topicId: string) {
    this.ensurePsychologist(role);
    const topic = await this.topicsRepo.findOne({ where: { id: topicId, userId: patientUserId } });
    if (!topic) throw new NotFoundException({ code: 'TOPIC_NOT_FOUND', message: 'Tema no encontrado' });
    await this.topicsRepo.remove(topic);
    return { id: topicId, deleted: true };
  }
}

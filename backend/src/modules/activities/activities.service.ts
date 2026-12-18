import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isActivityDueOnDate, todayDateString } from '../../common/utils/date.util';
import { enforceStorageQuota } from '../../common/utils/storage-quota.util';
import {
  ActivityCompletionEntity,
  VerificationStatus,
} from '../../entities/activity-completion.entity';
import {
  ActivityApprovalStatus,
  ActivityEntity,
  ActivitySource,
  CompletionMode,
  RecurrenceType,
} from '../../entities/activity.entity';
import { UserRole } from '../../entities/user.entity';
import { CompanionService } from '../companion/companion.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(ActivityEntity)
    private readonly activitiesRepo: Repository<ActivityEntity>,
    @InjectRepository(ActivityCompletionEntity)
    private readonly completionsRepo: Repository<ActivityCompletionEntity>,
    private readonly companionService: CompanionService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(
    patientUserId: string,
    reqUser: { username: string; role: UserRole },
    dto: {
      name: string;
      description?: string;
      materials?: string[];
      assignedDate?: string;
      isRecurring?: boolean;
      recurrenceType?: RecurrenceType;
      recurrenceDays?: number[];
      recurrenceInterval?: number;
      scheduledTime?: string;
      requiresFile?: boolean;
      durationMinutes?: number;
      prepDelaySeconds?: number;
      videoUrl?: string;
      completionMode?: CompletionMode;
      rewardWeaponKey?: string;
      source?: ActivitySource;
    },
  ) {
    const isPsycho = reqUser.role === UserRole.PSYCHOLOGIST;
    const isRecurring = Boolean(dto.isRecurring);
    const recurrenceType: RecurrenceType = isRecurring
      ? dto.recurrenceType && dto.recurrenceType !== 'NONE'
        ? dto.recurrenceType
        : 'DAILY'
      : 'NONE';

    const source: ActivitySource = isPsycho ? 'PSYCHOLOGIST' : dto.source || 'ROUTINE';
    // Actividades propuestas por el paciente nacen pendientes de aprobación de la psicóloga
    const approvalStatus: ActivityApprovalStatus = isPsycho ? 'APPROVED' : 'PENDING_APPROVAL';

    let grantedWeapon = null;
    if (isPsycho && dto.rewardWeaponKey && dto.rewardWeaponKey.trim()) {
      // Valida el nivel del paciente antes de otorgar el arma
      grantedWeapon = await this.companionService.grantGearByPsychologist(reqUser, patientUserId, {
        weaponKey: dto.rewardWeaponKey.trim(),
        note: `Recompensa por actividad: ${dto.name.trim()}`,
      });
    }

    const activity = await this.activitiesRepo.save(
      this.activitiesRepo.create({
        userId: patientUserId,
        createdByRole: reqUser.role,
        name: dto.name.trim(),
        description: (dto.description || '').trim(),
        materials: Array.isArray(dto.materials)
          ? dto.materials.map((m) => m.trim()).filter(Boolean)
          : [],
        assignedDate: dto.assignedDate || todayDateString(),
        isRecurring,
        recurrenceType,
        recurrenceDays: Array.isArray(dto.recurrenceDays) ? dto.recurrenceDays : [],
        recurrenceInterval: dto.recurrenceInterval || 1,
        scheduledTime: dto.scheduledTime || '09:00',
        requiresFile: Boolean(dto.requiresFile),
        durationMinutes: Math.max(0, Number(dto.durationMinutes || 0)),
        prepDelaySeconds: Math.max(0, Number(dto.prepDelaySeconds ?? 30)),
        videoUrl: dto.videoUrl && dto.videoUrl.trim() ? dto.videoUrl.trim() : null,
        completionMode: dto.completionMode === 'PSYCHOLOGIST_ONLY' ? 'PSYCHOLOGIST_ONLY' : 'PATIENT',
        approvalStatus,
        rewardWeaponKey: grantedWeapon ? grantedWeapon.weaponKey : null,
        source,
        active: true,
      }),
    );

    if (isPsycho) {
      await this.notificationsService.notifyByScope({
        scope: 'PATIENT',
        patientUserId,
        title: '📋 Nueva actividad de tu psicóloga',
        body: activity.name,
        url: '/',
      });
    } else {
      await this.notificationsService.notifyByScope({
        scope: 'PSYCHOLOGIST',
        patientUserId,
        title: '⏳ Actividad propuesta para aprobación',
        body: `El paciente propuso: "${activity.name}"`,
        url: '/',
      });
    }

    return { activity, grantedWeapon };
  }

  async approveActivity(
    reqUser: { role: UserRole },
    patientUserId: string,
    activityId: string,
    status: 'APPROVED' | 'REJECTED',
  ) {
    if (reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede aprobar o rechazar actividades propuestas',
      });
    }
    const activity = await this.activitiesRepo.findOne({
      where: { id: activityId, userId: patientUserId, active: true },
    });
    if (!activity) {
      throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: 'Actividad no encontrada' });
    }
    activity.approvalStatus = status;
    if (status === 'REJECTED') {
      activity.active = false;
    }
    await this.activitiesRepo.save(activity);

    await this.notificationsService.notifyByScope({
      scope: 'PATIENT',
      patientUserId,
      title: status === 'APPROVED' ? '✅ Actividad aprobada' : '❌ Actividad rechazada',
      body: `"${activity.name}" fue ${status === 'APPROVED' ? 'aprobada por tu psicóloga' : 'rechazada'}.`,
      url: '/',
    });

    return activity;
  }

  async getToday(patientUserId: string) {
    const today = todayDateString();
    const all = await this.activitiesRepo.find({
      where: { userId: patientUserId, active: true },
      order: { scheduledTime: 'ASC', createdAt: 'ASC' },
    });

    const pendingApproval = all.filter((a) => a.approvalStatus === 'PENDING_APPROVAL');
    const approved = all.filter((a) => a.approvalStatus === 'APPROVED');
    const dueToday = approved.filter((act) => isActivityDueOnDate(act, today));

    const completionsToday = await this.completionsRepo.find({
      where: { userId: patientUserId, completedDate: today },
    });
    const byActivity = new Map(completionsToday.map((c) => [c.activityId, c]));

    const items = dueToday.map((act) => {
      const comp = byActivity.get(act.id) || null;
      return {
        ...act,
        completedToday: Boolean(comp),
        completion: comp
          ? {
              id: comp.id,
              randomScore: comp.randomScore,
              completedAt: comp.completedAt,
              fileName: comp.fileName,
              fileUrl: comp.fileUrl,
              verificationStatus: comp.verificationStatus,
              psychologistNote: comp.psychologistNote,
              psychologistFileName: comp.psychologistFileName,
              psychologistFileUrl: comp.psychologistFileUrl,
            }
          : null,
      };
    });

    const totalCount = items.length;
    const completedCount = items.filter((i) => i.completedToday).length;
    const todayPoints = completionsToday.reduce((s, c) => s + c.randomScore, 0);

    return {
      date: today,
      totalCount,
      completedCount,
      todayPoints,
      allCompletedToday: totalCount > 0 && completedCount === totalCount,
      items,
      pendingApproval,
    };
  }

  async getAll(patientUserId: string) {
    return this.activitiesRepo.find({
      where: { userId: patientUserId, active: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getCompletedHistory(patientUserId: string) {
    const list = await this.completionsRepo.find({
      where: { userId: patientUserId },
      relations: ['activity'],
      order: { completedAt: 'DESC' },
    });

    return list.map((c) => ({
      id: c.id,
      activityId: c.activityId,
      activityName: c.activity?.name || 'Actividad',
      activityDescription: c.activity?.description || '',
      materials: c.activity?.materials || [],
      isRecurring: c.activity?.isRecurring || false,
      source: c.activity?.source || 'ROUTINE',
      createdByRole: c.activity?.createdByRole || 'PATIENT',
      completedDate: c.completedDate,
      completedAt: c.completedAt,
      randomScore: c.randomScore,
      notes: c.notes,
      fileName: c.fileName,
      fileUrl: c.fileUrl,
      verificationStatus: c.verificationStatus,
      psychologistNote: c.psychologistNote,
      psychologistFileName: c.psychologistFileName,
      psychologistFileUrl: c.psychologistFileUrl,
      verifiedBy: c.verifiedBy,
    }));
  }

  async complete(
    reqUser: { userId: string; username: string; role: UserRole },
    patientUserId: string,
    activityId: string,
    notes: string,
    file?: Express.Multer.File,
  ) {
    enforceStorageQuota(file);

    const activity = await this.activitiesRepo.findOne({
      where: { id: activityId, userId: patientUserId, active: true },
    });
    if (!activity) {
      throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: 'La actividad no existe' });
    }
    if (activity.approvalStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'ACTIVITY_NOT_APPROVED',
        message: 'Esta actividad aún está pendiente de aprobación por tu psicóloga',
      });
    }
    if (reqUser.role === UserRole.PATIENT && activity.completionMode === 'PSYCHOLOGIST_ONLY') {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_COMPLETION_ONLY',
        message: 'Solo la psicóloga puede marcar esta actividad como completada',
      });
    }

    const today = todayDateString();
    const already = await this.completionsRepo.findOne({
      where: { activityId, userId: patientUserId, completedDate: today },
    });
    if (already) {
      throw new ConflictException({
        code: 'ALREADY_COMPLETED_TODAY',
        message: 'Esta actividad ya fue completada hoy',
      });
    }

    const isPsychologist = reqUser.role === UserRole.PSYCHOLOGIST;
    if (!isPsychologist && activity.requiresFile && !file) {
      throw new BadRequestException({
        code: 'FILE_REQUIRED',
        message: 'Esta actividad requiere subir un archivo de evidencia para completarla',
      });
    }

    const randomScore = Math.floor(Math.random() * 11);

    const completion = await this.completionsRepo.save(
      this.completionsRepo.create({
        activityId: activity.id,
        userId: patientUserId,
        completedDate: today,
        randomScore,
        notes: isPsychologist ? '' : (notes || '').trim(),
        fileName: !isPsychologist && file ? file.originalname : null,
        fileUrl: !isPsychologist && file ? `/uploads/${file.filename}` : null,
        verificationStatus: isPsychologist ? 'APPROVED' : 'SELF_CHECKED',
        psychologistNote: isPsychologist ? (notes || '').trim() : '',
        psychologistFileName: isPsychologist && file ? file.originalname : null,
        psychologistFileUrl: isPsychologist && file ? `/uploads/${file.filename}` : null,
        verifiedBy: isPsychologist ? reqUser.username : null,
      }),
    );

    const reward = await this.companionService.applyActivityReward(patientUserId, randomScore);

    return {
      completion,
      randomScore,
      reward,
      battleChargesEarned: reward?.battleChargesEarned || 0,
      battleUnlocked: (reward?.companion?.battleCharges || 0) > 0,
    };
  }

  async verifyCompletion(
    reqUser: { username: string; role: UserRole },
    patientUserId: string,
    completionId: string,
    status: VerificationStatus,
    psychologistNote?: string,
    file?: Express.Multer.File,
  ) {
    enforceStorageQuota(file);

    if (reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede validar o comentar actividades completadas',
      });
    }

    const comp = await this.completionsRepo.findOne({
      where: { id: completionId, userId: patientUserId },
    });
    if (!comp) {
      throw new NotFoundException({
        code: 'COMPLETION_NOT_FOUND',
        message: 'Registro de actividad completada no encontrado',
      });
    }

    comp.verificationStatus = status;
    if (psychologistNote !== undefined) comp.psychologistNote = (psychologistNote || '').trim();
    if (file) {
      comp.psychologistFileName = file.originalname;
      comp.psychologistFileUrl = `/uploads/${file.filename}`;
    }
    comp.verifiedBy = reqUser.username;
    const saved = await this.completionsRepo.save(comp);

    await this.notificationsService.notifyByScope({
      scope: 'PATIENT',
      patientUserId,
      title: '💬 Tu psicóloga revisó una actividad',
      body: comp.psychologistNote || 'Tienes una nueva validación o recompensa.',
      url: '/completed',
    });

    return saved;
  }

  async remove(patientUserId: string, activityId: string) {
    const activity = await this.activitiesRepo.findOne({
      where: { id: activityId, userId: patientUserId },
    });
    if (!activity) {
      throw new NotFoundException({ code: 'ACTIVITY_NOT_FOUND', message: 'La actividad no existe' });
    }
    activity.active = false;
    await this.activitiesRepo.save(activity);
    return { id: activityId, deleted: true };
  }
}

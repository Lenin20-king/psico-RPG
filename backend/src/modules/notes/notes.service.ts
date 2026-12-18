import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { todayDateString } from '../../common/utils/date.util';
import { enforceStorageQuota, getStorageQuotaInfo } from '../../common/utils/storage-quota.util';
import { NoteEntity, NoteVisibility } from '../../entities/note.entity';
import { UserRole } from '../../entities/user.entity';
import { AuthService } from '../auth/auth.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(NoteEntity)
    private readonly notesRepo: Repository<NoteEntity>,
    private readonly authService: AuthService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async list(role: UserRole, patientUserId: string) {
    const where: any = { userId: patientUserId };
    if (role !== UserRole.PSYCHOLOGIST) {
      where.visibility = 'SHARED';
    }
    const items = await this.notesRepo.find({
      where,
      order: { createdAt: 'DESC' },
    });
    return {
      shared: items.filter((n) => n.visibility === 'SHARED'),
      privateNotes: role === UserRole.PSYCHOLOGIST ? items.filter((n) => n.visibility === 'PSYCHOLOGIST_PRIVATE') : [],
      storage: getStorageQuotaInfo(),
    };
  }

  async create(
    reqUser: { role: UserRole },
    patientUserId: string,
    payload: {
      visibility?: NoteVisibility;
      title?: string;
      content: string;
      noteDate?: string;
      noteTime?: string;
    },
    file?: Express.Multer.File,
  ) {
    enforceStorageQuota(file);

    const visibility: NoteVisibility =
      payload.visibility === 'PSYCHOLOGIST_PRIVATE' ? 'PSYCHOLOGIST_PRIVATE' : 'SHARED';

    if (visibility === 'PSYCHOLOGIST_PRIVATE' && reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede crear notas privadas',
      });
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const patientName = await this.authService.getPatientNameById(patientUserId);

    const note = await this.notesRepo.save(
      this.notesRepo.create({
        userId: patientUserId,
        visibility,
        createdByRole: reqUser.role,
        patientNameSnapshot: patientName,
        noteDate: payload.noteDate || todayDateString(now),
        noteTime: payload.noteTime || `${hh}:${mm}`,
        title: (payload.title || '').trim(),
        content: payload.content.trim(),
        fileName: file ? file.originalname : null,
        fileUrl: file ? `/uploads/${file.filename}` : null,
      }),
    );

    if (visibility === 'SHARED') {
      await this.notificationsService.notifyByScope({
        scope: 'BOTH',
        patientUserId,
        title: '📝 Nueva nota compartida',
        body: `${note.title || note.content.slice(0, 60)}`,
        url: '/notes',
      });
    }

    return note;
  }

  async remove(reqUser: { role: UserRole }, patientUserId: string, id: string) {
    const note = await this.notesRepo.findOne({ where: { id, userId: patientUserId } });
    if (!note) {
      throw new NotFoundException({ code: 'NOTE_NOT_FOUND', message: 'La nota no existe' });
    }
    if (note.visibility === 'PSYCHOLOGIST_PRIVATE' && reqUser.role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({ code: 'PSYCHOLOGIST_ONLY', message: 'No tienes permiso para eliminar esta nota' });
    }
    await this.notesRepo.remove(note);
    return { id, deleted: true };
  }
}

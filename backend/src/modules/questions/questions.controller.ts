import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { todayDateString } from '../../common/utils/date.util';
import {
  PsychologistQuestionEntity,
  QuestionStatus,
} from '../../entities/psychologist-question.entity';
import { UserRole } from '../../entities/user.entity';
import { AuthService } from '../auth/auth.service';
import { NotificationsService } from '../notifications/notifications.service';

class CreateQuestionDto {
  @ApiProperty({ example: '¿Cómo manejar la ansiedad antes de dormir?' })
  @IsString()
  @MinLength(3)
  question: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  context?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  answerNote?: string;

  @ApiProperty({ required: false, enum: ['PENDING', 'IN_SESSION'] })
  @IsOptional()
  @IsIn(['PENDING', 'IN_SESSION'])
  status?: 'PENDING' | 'IN_SESSION';
}

class UpdateQuestionDto {
  @ApiProperty({ required: false, enum: ['PENDING', 'IN_SESSION', 'ANSWERED', 'EXPIRED'] })
  @IsOptional()
  @IsIn(['PENDING', 'IN_SESSION', 'ANSWERED', 'EXPIRED'])
  status?: QuestionStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  answerNote?: string;
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

@ApiTags('Psychologist Questions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/questions')
export class QuestionsController {
  constructor(
    @InjectRepository(PsychologistQuestionEntity)
    private readonly questionsRepo: Repository<PsychologistQuestionEntity>,
    private readonly authService: AuthService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async expireOldQuestions(patientId: string) {
    const open = await this.questionsRepo.find({
      where: [
        { userId: patientId, status: 'PENDING' },
        { userId: patientId, status: 'IN_SESSION' },
      ],
    });
    const now = Date.now();
    const toExpire = open.filter((q) => now - new Date(q.createdAt).getTime() >= THREE_DAYS_MS);
    if (toExpire.length > 0) {
      for (const q of toExpire) {
        q.status = 'EXPIRED';
      }
      await this.questionsRepo.save(toExpire);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Listar últimas 10 preguntas sin check + historial buscable por texto o ID (expira a los 3 días)' })
  async list(@Req() req: any, @Query('search') search?: string) {
    const patientId = await this.authService.getPatientUserId(req);
    await this.expireOldQuestions(patientId);

    const all = await this.questionsRepo.find({
      where: { userId: patientId },
      order: { createdAt: 'DESC' },
    });

    const unchecked = all.filter((q) => q.status === 'PENDING' || q.status === 'IN_SESSION');
    const activeTop10 = unchecked.slice(0, 10);

    const qSearch = (search || '').trim().toLowerCase();
    const history = qSearch
      ? all.filter(
          (q) =>
            q.shortCode.toLowerCase().includes(qSearch) ||
            q.id.toLowerCase().includes(qSearch) ||
            q.question.toLowerCase().includes(qSearch) ||
            q.context.toLowerCase().includes(qSearch) ||
            q.answerNote.toLowerCase().includes(qSearch),
        )
      : all;

    return {
      __message: 'Preguntas obtenidas correctamente',
      __data: {
        activeTop10,
        totalPendingCount: unchecked.length,
        history,
      },
    };
  }

  @Post()
  @ApiOperation({ summary: 'Crear pregunta (como Pendiente o En sesión; ambos pueden agregar)' })
  async create(@Req() req: any, @Body() body: CreateQuestionDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const shortCode = `Q-${Math.floor(1000 + Math.random() * 9000)}`;
    const item = await this.questionsRepo.save(
      this.questionsRepo.create({
        userId: patientId,
        shortCode,
        createdByRole: req.user.role,
        question: body.question.trim(),
        context: (body.context || '').trim(),
        answerNote: (body.answerNote || '').trim(),
        status: body.status === 'IN_SESSION' ? 'IN_SESSION' : 'PENDING',
        createdDate: todayDateString(),
      }),
    );

    await this.notificationsService.notifyByScope({
      scope: 'BOTH',
      patientUserId: patientId,
      title: `❓ Nueva pregunta (${shortCode})`,
      body: item.question,
      url: '/therapy',
    });

    return { __message: 'Pregunta guardada correctamente', __data: item };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar nota/respuesta (ambos) o cambiar estado/check/reactivar (solo psicóloga)' })
  async update(@Req() req: any, @Param('id') id: string, @Body() body: UpdateQuestionDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const item = await this.questionsRepo.findOne({ where: { id, userId: patientId } });
    if (!item) {
      throw new NotFoundException({ code: 'QUESTION_NOT_FOUND', message: 'La pregunta no existe' });
    }

    if (body.status !== undefined && body.status !== item.status) {
      if (req.user.role !== UserRole.PSYCHOLOGIST) {
        throw new ForbiddenException({
          code: 'PSYCHOLOGIST_ONLY',
          message: 'Solo la psicóloga puede marcar como contestada o regresar una pregunta expirada a pendiente',
        });
      }
      item.status = body.status;
      if (body.status === 'ANSWERED') {
        item.answeredBy = req.user.username;
        item.answeredAt = new Date();
      } else if (body.status === 'PENDING' || body.status === 'IN_SESSION') {
        // Si la psicóloga regresa una pregunta expirada o contestada, renueva su fecha para que no vuelva a expirar al instante
        item.createdAt = new Date();
      }
    }

    if (body.answerNote !== undefined) {
      item.answerNote = body.answerNote.trim();
    }

    await this.questionsRepo.save(item);
    return { __message: 'Pregunta actualizada correctamente', __data: item };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar pregunta' })
  async remove(@Req() req: any, @Param('id') id: string) {
    const patientId = await this.authService.getPatientUserId(req);
    const item = await this.questionsRepo.findOne({ where: { id, userId: patientId } });
    if (!item) {
      throw new NotFoundException({ code: 'QUESTION_NOT_FOUND', message: 'La pregunta no existe' });
    }
    await this.questionsRepo.remove(item);
    return { __message: 'Pregunta eliminada correctamente', __data: { id, deleted: true } };
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { VerificationStatus } from '../../entities/activity-completion.entity';
import { ActivitySource, CompletionMode, RecurrenceType } from '../../entities/activity.entity';
import { AuthService } from '../auth/auth.service';
import { ActivitiesService } from './activities.service';

class CreateActivityDto {
  @ApiProperty({ example: 'Meditar 10 minutos' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  materials?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isRecurring?: boolean;

  @ApiProperty({ required: false, enum: ['NONE', 'DAILY', 'WEEKLY', 'EVERY_N_DAYS'] })
  @IsOptional()
  @IsIn(['NONE', 'DAILY', 'WEEKLY', 'EVERY_N_DAYS'])
  recurrenceType?: RecurrenceType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  recurrenceDays?: number[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  recurrenceInterval?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  scheduledTime?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  requiresFile?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  durationMinutes?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  prepDelaySeconds?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiProperty({ required: false, enum: ['PATIENT', 'PSYCHOLOGIST_ONLY'] })
  @IsOptional()
  @IsIn(['PATIENT', 'PSYCHOLOGIST_ONLY'])
  completionMode?: CompletionMode;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rewardWeaponKey?: string;

  @ApiProperty({ required: false, enum: ['ROUTINE', 'PSYCHOLOGIST'] })
  @IsOptional()
  @IsIn(['ROUTINE', 'PSYCHOLOGIST'])
  source?: ActivitySource;
}

class ApproveActivityDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsIn(['APPROVED', 'REJECTED'])
  status: 'APPROVED' | 'REJECTED';
}

class VerifyCompletionDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED', 'SELF_CHECKED'] })
  @IsIn(['APPROVED', 'REJECTED', 'SELF_CHECKED'])
  status: VerificationStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  psychologistNote?: string;
}

@ApiTags('Activities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/activities')
export class ActivitiesController {
  constructor(
    private readonly activitiesService: ActivitiesService,
    private readonly authService: AuthService,
  ) {}

  @Get('today')
  @ApiOperation({ summary: 'Listar actividades aprobadas de hoy + propuestas pendientes de aprobación' })
  async today(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.getToday(patientId);
    return { __message: 'Actividades de hoy obtenidas correctamente', __data: data };
  }

  @Get('completed')
  @ApiOperation({ summary: 'Historial de tareas completadas' })
  async completed(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.getCompletedHistory(patientId);
    return { __message: 'Historial de completadas obtenido correctamente', __data: data };
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas las actividades activas' })
  async all(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.getAll(patientId);
    return { __message: 'Actividades obtenidas correctamente', __data: data };
  }

  @Post()
  @ApiOperation({ summary: 'Crear actividad (paciente crea pendiente de aprobación; psicóloga crea aprobada + arma opcional)' })
  async create(@Req() req: any, @Body() body: CreateActivityDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.create(patientId, req.user, body);
    return {
      __message:
        data.activity.approvalStatus === 'PENDING_APPROVAL'
          ? 'Actividad enviada para aprobación de tu psicóloga'
          : 'Actividad creada y aprobada correctamente',
      __data: data,
    };
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Solo Psicóloga: aprobar o rechazar una actividad propuesta por el paciente' })
  async approve(@Req() req: any, @Param('id') id: string, @Body() body: ApproveActivityDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.approveActivity(req.user, patientId, id, body.status);
    return {
      __message: body.status === 'APPROVED' ? 'Actividad aprobada correctamente' : 'Actividad rechazada',
      __data: data,
    };
  }

  @Post(':id/complete')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Completar actividad aprobada hoy (+0..10 pts y sorteo de peleas)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: process.env.UPLOADS_DIR || './uploads',
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async complete(
    @Req() req: any,
    @Param('id') id: string,
    @Body('notes') notes: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.complete(req.user, patientId, id, notes || '', file);
    return {
      __message: `¡Actividad completada! Obtuviste +${data.randomScore} puntos (0-10)`,
      __data: data,
    };
  }

  @Patch('completions/:id/verify')
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Solo Psicóloga: aprobar/rechazar, comentar y adjuntar meme/archivo' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: process.env.UPLOADS_DIR || './uploads',
        filename: (_req, file, cb) => {
          const unique = `psy-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async verify(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: VerifyCompletionDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.verifyCompletion(
      req.user,
      patientId,
      id,
      body.status,
      body.psychologistNote,
      file,
    );
    return { __message: 'Validación de psicóloga guardada correctamente', __data: data };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar actividad' })
  async remove(@Req() req: any, @Param('id') id: string) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.activitiesService.remove(patientId, id);
    return { __message: 'Actividad eliminada correctamente', __data: data };
  }
}

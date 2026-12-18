import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, Min, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';
import { SessionsService } from './sessions.service';

class ScheduleSessionDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isWeekly: boolean;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @ApiProperty({ example: '17:00' })
  @Matches(/^\d{2}:\d{2}$/)
  sessionTime: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sessionDate?: string;

  @ApiProperty({ required: false, enum: ['ONLINE', 'IN_PERSON'] })
  @IsOptional()
  @IsIn(['ONLINE', 'IN_PERSON'])
  modality?: 'ONLINE' | 'IN_PERSON';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

class RescheduleDto {
  @ApiProperty({ example: '2026-12-22' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proposedDate: string;

  @ApiProperty({ example: '18:30' })
  @Matches(/^\d{2}:\d{2}$/)
  proposedTime: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}

class RespondRescheduleDto {
  @ApiProperty({ enum: ['ACCEPT', 'DENY', 'COUNTER'] })
  @IsIn(['ACCEPT', 'DENY', 'COUNTER'])
  decision: 'ACCEPT' | 'DENY' | 'COUNTER';

  @ApiProperty({ required: false })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  proposedDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  proposedTime?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}

class AttendSessionDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  attended: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

class CreateTopicDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  title: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

class UpdateTopicDto {
  @ApiProperty({ enum: ['PENDING', 'COVERED'] })
  @IsIn(['PENDING', 'COVERED'])
  status: 'PENDING' | 'COVERED';
}

@ApiTags('Therapy Sessions & Reschedule')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/sessions')
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar sesiones, propuesta de cambio y recordatorio activo' })
  async list(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.list(patientId);
    return { __message: 'Sesiones obtenidas correctamente', __data: data };
  }

  @Post('schedule')
  @ApiOperation({ summary: 'Programar sesión semanal o puntual' })
  async schedule(@Req() req: any, @Body() body: ScheduleSessionDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.schedule(patientId, body);
    return { __message: 'Sesión programada correctamente', __data: data };
  }

  @Post(':id/reschedule')
  @ApiOperation({ summary: 'Solicitar cambio de horario con fecha y hora exactas' })
  async requestReschedule(@Req() req: any, @Param('id') id: string, @Body() body: RescheduleDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.requestReschedule(req.user, patientId, id, body);
    return { __message: 'Solicitud de cambio de horario enviada', __data: data };
  }

  @Post(':id/reschedule/respond')
  @ApiOperation({ summary: 'Aceptar, denegar o contraproponer nuevo horario de cita' })
  async respondReschedule(@Req() req: any, @Param('id') id: string, @Body() body: RespondRescheduleDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.respondReschedule(req.user, patientId, id, body);
    const msg =
      body.decision === 'ACCEPT'
        ? '✅ Nuevo horario aceptado y actualizado'
        : body.decision === 'DENY'
          ? 'Solicitud de cambio denegada'
          : '🔄 Nueva propuesta de horario enviada';
    return { __message: msg, __data: data };
  }

  @Post(':id/attend')
  @ApiOperation({ summary: 'Confirmar asistencia (ambos deben confirmar para otorgar puntos)' })
  async attend(@Req() req: any, @Param('id') id: string, @Body() body: AttendSessionDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.markAttendance(req.user, patientId, id, body.attended, body.notes);
    const msg = !body.attended
      ? 'Sesión marcada como no asistida'
      : data.bothConfirmed
        ? '🎉 ¡Asistencia confirmada por ambos! +25 pts, +25 HP y +1 pelea'
        : '✅ Confirmación guardada. Esperando a la otra parte para otorgar los puntos.';
    return { __message: msg, __data: data };
  }

  @Get('topics')
  @ApiOperation({ summary: 'Solo Psicóloga: listar temas privados de consulta' })
  async listTopics(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.listTopics(req.user.role, patientId);
    return { __message: 'Temas de consulta obtenidos correctamente', __data: data };
  }

  @Post('topics')
  @ApiOperation({ summary: 'Solo Psicóloga: agregar tema privado de consulta' })
  async createTopic(@Req() req: any, @Body() body: CreateTopicDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.createTopic(req.user.role, patientId, body.title, body.notes);
    return { __message: 'Tema guardado correctamente', __data: data };
  }

  @Patch('topics/:id')
  @ApiOperation({ summary: 'Solo Psicóloga: actualizar tema privado' })
  async updateTopic(@Req() req: any, @Param('id') id: string, @Body() body: UpdateTopicDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.updateTopic(req.user.role, patientId, id, body.status);
    return { __message: 'Tema actualizado correctamente', __data: data };
  }

  @Delete('topics/:id')
  @ApiOperation({ summary: 'Solo Psicóloga: eliminar tema privado' })
  async removeTopic(@Req() req: any, @Param('id') id: string) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.sessionsService.removeTopic(req.user.role, patientId, id);
    return { __message: 'Tema eliminado correctamente', __data: data };
  }
}

import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsObject, IsString } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UserRole } from '../../entities/user.entity';
import { NotificationsService } from './notifications.service';

class SubscribePushDto {
  @ApiProperty()
  @IsString()
  endpoint: string;

  @ApiProperty()
  @IsObject()
  keys: { p256dh: string; auth: string };
}

@ApiTags('Notifications (PWA Push)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('vapid-public-key')
  @ApiOperation({ summary: 'Obtener llave pública VAPID para suscripción Web Push' })
  vapidKey() {
    return { __message: 'Llave VAPID obtenida', __data: this.notificationsService.getVapidPublicKey() };
  }

  @Post('subscribe')
  @ApiOperation({ summary: 'Guardar suscripción Web Push del usuario actual' })
  async subscribe(@Req() req: any, @Body() body: SubscribePushDto) {
    const data = await this.notificationsService.subscribe(req.user.userId, body);
    return { __message: 'Suscripción de notificaciones guardada', __data: { id: data.id } };
  }

  @Post('test')
  @ApiOperation({ summary: 'Campana de prueba: enviar notificación Push al usuario actual' })
  async test(@Req() req: any) {
    const roleLabel = req.user.role === UserRole.PSYCHOLOGIST ? 'Psicóloga' : 'Paciente';
    const data = await this.notificationsService.sendTestToUser(req.user.userId, roleLabel);
    return { __message: 'Notificación de prueba disparada', __data: data };
  }
}

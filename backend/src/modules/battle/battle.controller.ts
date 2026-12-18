import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';
import { BattleService } from './battle.service';

class FightBattleDto {
  @ApiProperty({ required: false, description: 'Resultado de la pelea interactiva en la arena' })
  @IsOptional()
  @IsBoolean()
  clientWon?: boolean;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  turns?: string[];
}

@ApiTags('Battle Arena')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/battle')
export class BattleController {
  constructor(
    private readonly battleService: BattleService,
    private readonly authService: AuthService,
  ) {}

  @Get('status')
  @ApiOperation({ summary: 'Consultar peleas disponibles, jefe aleatorio actual e historial' })
  async status(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.battleService.getStatus(patientId);
    return { __message: 'Estado de batalla obtenido correctamente', __data: data };
  }

  @Post('fight')
  @ApiOperation({ summary: 'Registrar o ejecutar combate contra el jefe actual (consume 1 pelea disponible; ganar sube de nivel)' })
  async fight(@Req() req: any, @Body() body?: FightBattleDto) {
    const data = await this.battleService.fight(req.user, body);
    return {
      __message: data.won
        ? `🏆 ¡Derrotaste a ${data.battle.enemyName}! Subiste a Nivel ${data.newLevel}`
        : `💫 ${data.battle.enemyName} resistió esta vez. Te quedan ${data.reward?.companion?.battleCharges ?? 0} peleas disponibles.`,
      __data: data,
    };
  }
}

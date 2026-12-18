import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CompanionSpecies } from '../../entities/companion.entity';
import { AuthService } from '../auth/auth.service';
import { CompanionService } from './companion.service';

class SetupOnboardingDto {
  @ApiProperty({ required: false, example: 'Lenin' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  patientName?: string;

  @ApiProperty({ example: 'Kitsune' })
  @IsString()
  @MinLength(2)
  companionName: string;

  @ApiProperty({ enum: ['FOX', 'WOLF', 'OWL', 'DRAGON', 'PANDA', 'PANTHER'], example: 'FOX' })
  @IsIn(['FOX', 'WOLF', 'OWL', 'DRAGON', 'PANDA', 'PANTHER'])
  species: CompanionSpecies;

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
}

class EquipPowersDto {
  @ApiProperty({ example: ['fox_quick_paw', 'fox_calm_breath'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @IsString({ each: true })
  powerIds: string[];
}

class GrantWeaponDto {
  @ApiProperty({ example: 'psy_compass' })
  @IsString()
  weaponKey: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}

class ToggleEquipWeaponDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  equipped: boolean;
}

@ApiTags('Companion, Powers & Weapons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/companion')
export class CompanionController {
  constructor(
    private readonly companionService: CompanionService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Ver compañero, sus 12 poderes y las 16 armas (desbloqueables + psicóloga)' })
  async get(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.companionService.getCompanionForPatient(patientId);
    return { __message: 'Compañero obtenido correctamente', __data: data };
  }

  @Post('setup')
  @ApiOperation({ summary: 'Setup inicial: nombre paciente, 1 de 6 animales, 3 poderes al azar, 0 batallas' })
  async setup(@Req() req: any, @Body() body: SetupOnboardingDto) {
    const data = await this.companionService.setupOnboarding(req.user, body);
    return { __message: 'Configuración inicial guardada correctamente', __data: data };
  }

  @Patch('powers')
  @ApiOperation({ summary: 'Equipar hasta 4 poderes activos' })
  async equipPowers(@Req() req: any, @Body() body: EquipPowersDto) {
    const data = await this.companionService.equipPowers(req.user, body.powerIds);
    return { __message: 'Poderes activos actualizados', __data: data };
  }

  @Post('powers/:powerId/upgrade')
  @ApiOperation({ summary: 'Mejorar un poder desbloqueado usando puntos (hasta Nv. 5)' })
  async upgradePower(@Req() req: any, @Param('powerId') powerId: string) {
    const data = await this.companionService.upgradePower(req.user, powerId);
    return { __message: '✨ ¡Poder mejorado correctamente!', __data: data };
  }

  @Post('weapons/:weaponKey/unlock')
  @ApiOperation({ summary: 'Paciente: desbloquear un arma de usuario con puntos' })
  async unlockWeapon(@Req() req: any, @Param('weaponKey') weaponKey: string) {
    const data = await this.companionService.unlockUserWeapon(req.user, weaponKey);
    return { __message: '⚔️ ¡Arma desbloqueada correctamente!', __data: data };
  }

  @Post('gear')
  @ApiOperation({ summary: 'Solo Psicóloga: enviar arma especial acorde al nivel del paciente' })
  async grantGear(@Req() req: any, @Body() body: GrantWeaponDto) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.companionService.grantGearByPsychologist(req.user, patientId, body);
    return { __message: `🎁 ¡Arma "${data.name}" enviada al compañero!`, __data: data };
  }

  @Patch('gear/:id/equip')
  @ApiOperation({ summary: 'Paciente: equipar o desequipar arma (máximo 4 equipadas)' })
  async toggleEquip(@Req() req: any, @Param('id') id: string, @Body() body: ToggleEquipWeaponDto) {
    const data = await this.companionService.toggleEquipWeapon(req.user, id, body.equipped);
    return { __message: body.equipped ? 'Arma equipada' : 'Arma desequipada', __data: data };
  }

  @Post('gear/:id/upgrade')
  @ApiOperation({ summary: 'Paciente: mejorar un arma con puntos (hasta Nv. 5)' })
  async upgradeWeapon(@Req() req: any, @Param('id') id: string) {
    const data = await this.companionService.upgradeWeapon(req.user, id);
    return { __message: '⚔️ ¡Arma mejorada correctamente!', __data: data };
  }

  @Delete('gear/:id')
  @ApiOperation({ summary: 'Solo Psicóloga: retirar un arma' })
  async removeGear(@Req() req: any, @Param('id') id: string) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.companionService.removeGear(req.user, patientId, id);
    return { __message: 'Arma retirada correctamente', __data: data };
  }
}

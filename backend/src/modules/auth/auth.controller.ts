import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';

class LoginDto {
  @ApiProperty({ example: 'dev-lab' })
  @IsString()
  @MinLength(3)
  username: string;

  @ApiProperty({ example: 'DevLab2026!' })
  @IsString()
  @MinLength(4)
  password: string;
}

class UpdatePatientNameDto {
  @ApiProperty({ example: 'Carlos Pérez' })
  @IsString()
  @MinLength(2)
  fullName: string;
}

@ApiTags('Auth & Patients')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión (cuentas privadas configuradas en .env)' })
  async login(@Body() body: LoginDto) {
    const data = await this.authService.login(body.username, body.password);
    return { __message: 'Sesión iniciada correctamente', __data: data };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  async me(@Req() req: any) {
    const data = await this.authService.getProfile(req.user.userId);
    return { __message: 'Perfil obtenido correctamente', __data: data };
  }

  @Get('patients')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Solo Psicóloga: listar pacientes habilitados (hasta MAX_PATIENTS en .env)' })
  async listPatients(@Req() req: any) {
    const data = await this.authService.listPatients(req.user.role);
    return { __message: 'Pacientes obtenidos correctamente', __data: data };
  }

  @Patch('patients/:id/name')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Solo Psicóloga: editar nombre de un paciente' })
  async updatePatientName(@Req() req: any, @Param('id') id: string, @Body() body: UpdatePatientNameDto) {
    const data = await this.authService.updatePatientName(req.user.role, id, body.fullName);
    return { __message: 'Nombre del paciente actualizado correctamente', __data: data };
  }
}

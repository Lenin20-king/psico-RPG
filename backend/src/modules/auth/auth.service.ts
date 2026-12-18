import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { CompanionEntity } from '../../entities/companion.entity';
import { UserEntity, UserRole } from '../../entities/user.entity';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(CompanionEntity)
    private readonly companionRepo: Repository<CompanionEntity>,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit() {
    const maxPatients = Math.max(1, Number(process.env.MAX_PATIENTS || 3));
    const rawList = (process.env.PATIENT_ACCOUNTS || '').trim();

    const parsedPatients: Array<{ username: string; password: string; fullName: string }> = [];
    if (rawList) {
      for (const entry of rawList.split(',')) {
        const parts = entry.split(':').map((s) => s.trim());
        if (parts.length >= 2 && parts[0] && parts[1]) {
          parsedPatients.push({
            username: parts[0].toLowerCase(),
            password: parts[1],
            fullName: parts[2] || parts[0],
          });
        }
      }
    } else {
      parsedPatients.push({
        username: (process.env.PATIENT_USER || 'dev-lab').trim().toLowerCase(),
        password: process.env.PATIENT_PASS || 'DevLab2026!',
        fullName: process.env.PATIENT_NAME || 'Paciente DevLab',
      });
    }

    for (const p of parsedPatients.slice(0, maxPatients)) {
      await this.ensurePrivateUser({
        username: p.username,
        password: p.password,
        fullName: p.fullName,
        role: UserRole.PATIENT,
        onboardingCompleted: false,
      });
    }

    await this.ensurePrivateUser({
      username: (process.env.PSYCHOLOGIST_USER || 'psicologa').trim().toLowerCase(),
      password: process.env.PSYCHOLOGIST_PASS || 'Psico2026!',
      fullName: process.env.PSYCHOLOGIST_NAME || 'Dra. Psicóloga',
      role: UserRole.PSYCHOLOGIST,
      onboardingCompleted: true,
    });
  }

  private async ensurePrivateUser(cfg: {
    username: string;
    password: string;
    fullName: string;
    role: UserRole;
    onboardingCompleted: boolean;
  }) {
    const existing = await this.usersRepo.findOne({ where: { username: cfg.username } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(cfg.password, 10);
      await this.usersRepo.save(
        this.usersRepo.create({
          username: cfg.username,
          fullName: cfg.fullName,
          passwordHash,
          role: cfg.role,
          onboardingCompleted: cfg.onboardingCompleted,
        }),
      );
    }
  }

  async login(username: string, password: string) {
    const cleanUser = username.trim().toLowerCase();
    const user = await this.usersRepo.findOne({ where: { username: cleanUser } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Usuario o contraseña incorrectos (acceso exclusivo para pacientes y psicóloga)',
      });
    }

    const accessToken = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      role: user.role,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException({ code: 'USER_NOT_FOUND', message: 'Sesión inválida' });
    }
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
    };
  }

  async listPatients(role: UserRole) {
    if (role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede ver el listado de pacientes',
      });
    }
    const maxPatients = Math.max(1, Number(process.env.MAX_PATIENTS || 3));
    const patients = await this.usersRepo.find({
      where: { role: UserRole.PATIENT },
      order: { createdAt: 'ASC' },
      take: maxPatients,
    });
    const companions = await this.companionRepo.find();
    const byUser = new Map(companions.map((c) => [c.userId, c]));

    return {
      maxPatients,
      patients: patients.map((p) => {
        const comp = byUser.get(p.id);
        return {
          id: p.id,
          username: p.username,
          fullName: p.fullName,
          onboardingCompleted: p.onboardingCompleted,
          companion: comp
            ? { name: comp.name, species: comp.species, level: comp.level, wins: comp.wins }
            : null,
        };
      }),
    };
  }

  async updatePatientName(role: UserRole, patientId: string, fullName: string) {
    if (role !== UserRole.PSYCHOLOGIST) {
      throw new ForbiddenException({
        code: 'PSYCHOLOGIST_ONLY',
        message: 'Solo la psicóloga puede editar el nombre de un paciente',
      });
    }
    const patient = await this.usersRepo.findOne({ where: { id: patientId, role: UserRole.PATIENT } });
    if (!patient) {
      throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'Paciente no encontrado' });
    }
    patient.fullName = fullName.trim();
    await this.usersRepo.save(patient);
    return { id: patient.id, username: patient.username, fullName: patient.fullName };
  }

  async getPsychologistUserIds(): Promise<string[]> {
    const list = await this.usersRepo.find({ where: { role: UserRole.PSYCHOLOGIST } });
    return list.map((u) => u.id);
  }

  async getPatientNameById(patientId: string): Promise<string> {
    const p = await this.usersRepo.findOne({ where: { id: patientId } });
    return p?.fullName || p?.username || 'Paciente';
  }

  /**
   * Resuelve el ID del paciente activo:
   * - Si es PATIENT: siempre su propio userId.
   * - Si es PSYCHOLOGIST: lee header `x-patient-id` (requerido; si no viene, error claro).
   */
  async getPatientUserId(req: any): Promise<string> {
    const requestUser = req?.user || req;
    if (requestUser.role === UserRole.PATIENT) {
      return requestUser.userId;
    }
    const headerId = req?.headers?.['x-patient-id'] || req?.query?.patientId;
    if (!headerId) {
      throw new BadRequestException({
        code: 'PATIENT_NOT_SELECTED',
        message: 'Selecciona un paciente activo en el listado de pacientes primero',
      });
    }
    const patient = await this.usersRepo.findOne({
      where: { id: String(headerId), role: UserRole.PATIENT },
    });
    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'El paciente seleccionado no existe',
      });
    }
    return patient.id;
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { getStorageQuotaInfo } from '../../common/utils/storage-quota.util';
import { NoteVisibility } from '../../entities/note.entity';
import { AuthService } from '../auth/auth.service';
import { NotesService } from './notes.service';

@ApiTags('Notes (Compartidas & Privadas Psicóloga)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/notes')
export class NotesController {
  constructor(
    private readonly notesService: NotesService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar notas compartidas (y privadas si es psicóloga)' })
  async list(@Req() req: any) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.notesService.list(req.user.role, patientId);
    return { __message: 'Notas obtenidas correctamente', __data: data };
  }

  @Get('storage')
  @ApiOperation({ summary: 'Consultar espacio usado y límite de archivos' })
  storage() {
    return { __message: 'Espacio consultado correctamente', __data: getStorageQuotaInfo() };
  }

  @Post()
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Crear nota compartida o nota privada de psicóloga (con archivo opcional)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: process.env.UPLOADS_DIR || './uploads',
        filename: (_req, file, cb) => {
          const unique = `note-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async create(
    @Req() req: any,
    @Body()
    body: {
      visibility?: NoteVisibility;
      title?: string;
      content: string;
      noteDate?: string;
      noteTime?: string;
    },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.notesService.create(req.user, patientId, body, file);
    return { __message: 'Nota guardada correctamente', __data: data };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar nota' })
  async remove(@Req() req: any, @Param('id') id: string) {
    const patientId = await this.authService.getPatientUserId(req);
    const data = await this.notesService.remove(req.user, patientId, id);
    return { __message: 'Nota eliminada correctamente', __data: data };
  }
}

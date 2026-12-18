import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { generateFolio } from '../utils/date.util';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest();
    const res = ctx.getResponse();
    const folio = req.headers['x-folio'] || generateFolio();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'INTERNAL SERVER ERROR';
    let details: any[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;

      if (status === 400) code = 'BAD_REQUEST';
      else if (status === 401) code = 'UNAUTHORIZED';
      else if (status === 403) code = 'FORBIDDEN';
      else if (status === 404) code = 'NOT_FOUND';
      else if (status === 409) code = 'CONFLICT';
      else if (status === 422) code = 'VALIDATION_ERROR';

      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        if (body.code) code = body.code;
        if (Array.isArray(body.message)) {
          message = 'Error de validación en los datos enviados';
          details = body.message;
        } else {
          message = body.message || message;
          if (Array.isArray(body.details)) details = body.details;
        }
      }
    } else {
      details = [
        {
          code: 'S|500|UNEXPECTED_ERROR',
          message: 'Ocurrió un error inesperado en %method %url',
          params: { method: req.method, url: req.url },
        },
      ];
    }

    res.setHeader('X-Folio', folio);
    const payload: Record<string, any> = {
      folio,
      status,
      code,
      message,
      timestamp: new Date().toISOString(),
    };
    if (details && details.length > 0) {
      payload.details = details;
    }
    res.status(status).json(payload);
  }
}

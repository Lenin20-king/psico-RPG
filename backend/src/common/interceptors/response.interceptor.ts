import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { generateFolio } from '../utils/date.util';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();
    const folio = req.headers['x-folio'] || generateFolio();
    res.setHeader('X-Folio', folio);
    res.setHeader('Cache-Control', 'no-store');

    return next.handle().pipe(
      map((result) => {
        const status = res.statusCode || 200;
        const message = result?.__message || 'Operación exitosa';
        const data = result && '__data' in result ? result.__data : result;
        return {
          folio,
          status,
          code: status === 201 ? 'CREATED' : 'OK',
          message,
          timestamp: new Date().toISOString(),
          data,
        };
      }),
    );
  }
}


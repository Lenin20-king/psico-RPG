import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const uploadsDir = process.env.UPLOADS_DIR || join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }

  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: true,
    credentials: true,
    exposedHeaders: ['X-Folio'],
  });

  app.use('/uploads', express.static(uploadsDir));

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Routine & Therapy RPG — MS API (NestJS)')
    .setDescription(
      'MS privado para Paciente y Psicóloga: rutinas diarias, puntajes aleatorios 0-10, compañero animal (Nv. máx 100), archivos, sesiones y batalla diaria.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('swagger', app, document);

  // Modo imagen única (Frontend PWA + Backend NestJS en el mismo puerto y dominio dinámico)
  const staticDir = process.env.STATIC_DIR || join(process.cwd(), 'public');
  if (existsSync(join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir));
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.get('*', (req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (
        req.path.startsWith('/api') ||
        req.path.startsWith('/uploads') ||
        req.path.startsWith('/swagger')
      ) {
        return next();
      }
      return res.sendFile(join(staticDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 8090);
  await app.listen(port, '0.0.0.0');
  console.log(`MS NestJS listening on http://0.0.0.0:${port} (Swagger: /swagger)`);
}

bootstrap();

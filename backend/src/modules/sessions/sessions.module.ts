import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionTopicEntity } from '../../entities/session-topic.entity';
import { TherapySessionEntity } from '../../entities/therapy-session.entity';
import { AuthModule } from '../auth/auth.module';
import { CompanionModule } from '../companion/companion.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TherapySessionEntity, SessionTopicEntity]),
    AuthModule,
    CompanionModule,
    NotificationsModule,
  ],
  controllers: [SessionsController],
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}

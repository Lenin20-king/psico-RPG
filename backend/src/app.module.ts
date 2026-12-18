import { Controller, Get, Module } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getStorageQuotaInfo } from './common/utils/storage-quota.util';
import { ActivityCompletionEntity } from './entities/activity-completion.entity';
import { ActivityEntity } from './entities/activity.entity';
import { BattleLogEntity } from './entities/battle-log.entity';
import { CompanionGearEntity } from './entities/companion-gear.entity';
import { CompanionEntity } from './entities/companion.entity';
import { NoteEntity } from './entities/note.entity';
import { PsychologistQuestionEntity } from './entities/psychologist-question.entity';
import { PushSubscriptionEntity } from './entities/push-subscription.entity';
import { SessionTopicEntity } from './entities/session-topic.entity';
import { TherapySessionEntity } from './entities/therapy-session.entity';
import { UserEntity } from './entities/user.entity';
import { ActivitiesModule } from './modules/activities/activities.module';
import { AuthModule } from './modules/auth/auth.module';
import { BattleModule } from './modules/battle/battle.module';
import { CompanionModule } from './modules/companion/companion.module';
import { NotesModule } from './modules/notes/notes.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { SessionsModule } from './modules/sessions/sessions.module';

@ApiTags('Health')
@Controller('api/v1/health')
class HealthController {
  @Get()
  @ApiOperation({ summary: 'Health check y cuota de almacenamiento del MS NestJS' })
  check() {
    return {
      __message: 'Servicio operando correctamente',
      __data: {
        status: 'UP',
        service: 'ms-routine-api',
        version: '2.0.0',
        storage: getStorageQuotaInfo(),
      },
    };
  }
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      ...(process.env.DATABASE_URL
        ? {
            url: process.env.DATABASE_URL,
            ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
          }
        : {
            host: process.env.DB_HOST || '127.0.0.1',
            port: Number(process.env.DB_PORT || 5433),
            username: process.env.DB_USER || 'routine_user',
            password: process.env.DB_PASSWORD || 'routine_pass_2026',
            database: process.env.DB_NAME || 'routine_rpg_db',
          }),
      entities: [
        UserEntity,
        CompanionEntity,
        CompanionGearEntity,
        ActivityEntity,
        ActivityCompletionEntity,
        TherapySessionEntity,
        SessionTopicEntity,
        PsychologistQuestionEntity,
        BattleLogEntity,
        NoteEntity,
        PushSubscriptionEntity,
      ],
      synchronize: true,
    }),
    AuthModule,
    NotificationsModule,
    CompanionModule,
    ActivitiesModule,
    SessionsModule,
    QuestionsModule,
    BattleModule,
    NotesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

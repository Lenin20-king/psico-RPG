import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityCompletionEntity } from '../../entities/activity-completion.entity';
import { ActivityEntity } from '../../entities/activity.entity';
import { CompanionGearEntity } from '../../entities/companion-gear.entity';
import { CompanionEntity } from '../../entities/companion.entity';
import { TherapySessionEntity } from '../../entities/therapy-session.entity';
import { UserEntity } from '../../entities/user.entity';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CompanionController } from './companion.controller';
import { CompanionService } from './companion.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanionEntity,
      CompanionGearEntity,
      UserEntity,
      ActivityEntity,
      ActivityCompletionEntity,
      TherapySessionEntity,
    ]),
    AuthModule,
    NotificationsModule,
  ],
  controllers: [CompanionController],
  providers: [CompanionService],
  exports: [CompanionService],
})
export class CompanionModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityCompletionEntity } from '../../entities/activity-completion.entity';
import { ActivityEntity } from '../../entities/activity.entity';
import { AuthModule } from '../auth/auth.module';
import { CompanionModule } from '../companion/companion.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivitiesController } from './activities.controller';
import { ActivitiesService } from './activities.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ActivityEntity, ActivityCompletionEntity]),
    AuthModule,
    CompanionModule,
    NotificationsModule,
  ],
  controllers: [ActivitiesController],
  providers: [ActivitiesService],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}

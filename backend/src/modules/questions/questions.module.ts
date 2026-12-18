import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PsychologistQuestionEntity } from '../../entities/psychologist-question.entity';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { QuestionsController } from './questions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PsychologistQuestionEntity]), AuthModule, NotificationsModule],
  controllers: [QuestionsController],
})
export class QuestionsModule {}

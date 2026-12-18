import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BattleLogEntity } from '../../entities/battle-log.entity';
import { ActivitiesModule } from '../activities/activities.module';
import { AuthModule } from '../auth/auth.module';
import { CompanionModule } from '../companion/companion.module';
import { BattleController } from './battle.controller';
import { BattleService } from './battle.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BattleLogEntity]),
    AuthModule,
    ActivitiesModule,
    CompanionModule,
  ],
  controllers: [BattleController],
  providers: [BattleService],
})
export class BattleModule {}

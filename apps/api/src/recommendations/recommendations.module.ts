import { Module } from '@nestjs/common';
import { DbModule } from '../db/db.module';
import {
  BoughtTogetherController,
  RecommendationsController,
} from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';

@Module({
  imports: [DbModule],
  controllers: [RecommendationsController, BoughtTogetherController],
  providers: [RecommendationsService],
})
export class RecommendationsModule {}

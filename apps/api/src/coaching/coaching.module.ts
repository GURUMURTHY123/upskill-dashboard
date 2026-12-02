import { Module } from '@nestjs/common';
import { LearningModule } from '../learning/learning.module';
import { CheckInsController } from './check-ins.controller';
import { CheckInsService } from './check-ins.service';
import { RiskQueueController } from './risk-queue.controller';
import { RiskQueueService } from './risk-queue.service';

@Module({
  imports: [LearningModule],
  controllers: [RiskQueueController, CheckInsController],
  providers: [RiskQueueService, CheckInsService],
})
export class CoachingModule {}

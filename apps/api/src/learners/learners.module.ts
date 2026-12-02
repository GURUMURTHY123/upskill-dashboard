import { Module } from '@nestjs/common';
import { LearningModule } from '../learning/learning.module';
import { LearnersController } from './learners.controller';
import { LearnersService } from './learners.service';

@Module({
  imports: [LearningModule],
  controllers: [LearnersController],
  providers: [LearnersService],
})
export class LearnersModule {}

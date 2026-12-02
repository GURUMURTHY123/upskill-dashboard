import { Module } from '@nestjs/common';
import { LearningRepository } from './learning.repository';
import { LearningService } from './learning.service';

@Module({ providers: [LearningRepository, LearningService], exports: [LearningService] })
export class LearningModule {}

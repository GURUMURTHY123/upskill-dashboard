import { Module } from '@nestjs/common';
import { LearningModule } from '../learning/learning.module';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';

@Module({
  imports: [LearningModule],
  controllers: [CoursesController],
  providers: [CoursesService],
})
export class CoursesModule {}

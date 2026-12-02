import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import type { RecommendationResponse } from '@upskill/contracts';
import { StudentInCenterGuard } from '../common/guards/student-in-center.guard';
import { RecommendationsService } from './recommendations.service';

@UseGuards(StudentInCenterGuard)
@Controller('students/:studentId/recommendation')
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get()
  get(@Param('studentId') studentId: string): Promise<RecommendationResponse> {
    return this.recommendations.forStudent(studentId);
  }
}

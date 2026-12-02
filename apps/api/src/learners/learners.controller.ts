import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import type { GoalPath, LearnerSummary } from '@upskill/contracts';
import { CurrentPrincipal } from '../common/decorators/current-principal.decorator';
import { StudentInCenterGuard } from '../common/guards/student-in-center.guard';
import { Principal } from '../common/types/principal';
import { LearnersService } from './learners.service';

@Controller('students')
export class LearnersController {
  constructor(private readonly learners: LearnersService) {}

  @Get()
  list(@CurrentPrincipal() principal: Principal): Promise<LearnerSummary[]> {
    return this.learners.list(principal);
  }

  @UseGuards(StudentInCenterGuard)
  @Get(':studentId')
  get(
    @CurrentPrincipal() principal: Principal,
    @Param('studentId') studentId: string,
  ): Promise<LearnerSummary> {
    return this.learners.get(principal, studentId);
  }

  @UseGuards(StudentInCenterGuard)
  @Get(':studentId/path')
  paths(@Param('studentId') studentId: string): Promise<GoalPath[]> {
    return this.learners.paths(studentId);
  }
}

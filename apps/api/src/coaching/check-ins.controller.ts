import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { createCheckInRequestSchema } from '@upskill/contracts';
import type { CheckIn, CreateCheckInRequest } from '@upskill/contracts';
import { CurrentPrincipal } from '../common/decorators/current-principal.decorator';
import { StudentInCenterGuard } from '../common/guards/student-in-center.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { Principal } from '../common/types/principal';
import { CheckInsService } from './check-ins.service';

@UseGuards(StudentInCenterGuard)
@Controller('students/:studentId/check-ins')
export class CheckInsController {
  constructor(private readonly checkIns: CheckInsService) {}

  @Get()
  list(
    @CurrentPrincipal() principal: Principal,
    @Param('studentId') studentId: string,
  ): Promise<CheckIn[]> {
    return this.checkIns.list(principal, studentId);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentPrincipal() principal: Principal,
    @Param('studentId') studentId: string,
    @Body(new ZodValidationPipe(createCheckInRequestSchema)) body: CreateCheckInRequest,
  ): Promise<CheckIn> {
    return this.checkIns.create(principal, studentId, body);
  }
}

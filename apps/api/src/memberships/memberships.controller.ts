import { Body, Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { transferRequestSchema } from '@upskill/contracts';
import type { TransferRequest, TransferResponse } from '@upskill/contracts';
import { CurrentPrincipal } from '../common/decorators/current-principal.decorator';
import { StudentInCenterGuard } from '../common/guards/student-in-center.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { Principal } from '../common/types/principal';
import { MembershipsService } from './memberships.service';

@UseGuards(StudentInCenterGuard)
@Controller('students/:studentId/transfer')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Post()
  @HttpCode(200)
  transfer(
    @CurrentPrincipal() principal: Principal,
    @Param('studentId') studentId: string,
    @Body(new ZodValidationPipe(transferRequestSchema)) body: TransferRequest,
  ): Promise<TransferResponse> {
    return this.memberships.transfer(principal, studentId, body.toCenterId);
  }
}

import { Controller, Get } from '@nestjs/common';
import type { RiskQueue } from '@upskill/contracts';
import { CurrentPrincipal } from '../common/decorators/current-principal.decorator';
import { Principal } from '../common/types/principal';
import { RiskQueueService } from './risk-queue.service';

@Controller('risk-queue')
export class RiskQueueController {
  constructor(private readonly queue: RiskQueueService) {}

  @Get()
  get(@CurrentPrincipal() principal: Principal): Promise<RiskQueue> {
    return this.queue.forCenter(principal);
  }
}

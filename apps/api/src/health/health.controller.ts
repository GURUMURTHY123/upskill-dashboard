import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { HealthResponse } from '@upskill/contracts';
import { Public } from '../common/decorators/public.decorator';
import { VERSION } from '../common/version';
import { PrismaService } from '../prisma/prisma.service';

/**
 * GET /api/health
 *   200 when the process is up AND the database answers.
 *   503 when the database does not, so a load balancer stops sending traffic.
 */
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check(@Res({ passthrough: true }) res: Response): Promise<HealthResponse> {
    let database: 'up' | 'down' = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
      res.status(503);
    }
    return {
      status: database === 'up' ? 'ok' : 'error',
      version: VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      checks: { database },
    };
  }
}

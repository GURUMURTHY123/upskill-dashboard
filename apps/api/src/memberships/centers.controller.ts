import { Controller, Get } from '@nestjs/common';
import type { Center } from '@upskill/contracts';
import { PrismaService } from '../prisma/prisma.service';

/**
 * GET /api/centers: where a learner can be moved. Centers are not private (a coach already
 * knows the center names), so every signed-in coach gets the full list; the move dialog leaves
 * out their own.
 */
@Controller('centers')
export class CentersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(): Promise<Center[]> {
    return this.prisma.center.findMany({
      select: { id: true, name: true, timezone: true },
      orderBy: { name: 'asc' },
    });
  }
}

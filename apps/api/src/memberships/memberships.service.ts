import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { TransferResponse } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { Principal } from '../common/types/principal';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MembershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /**
   * Move a learner to another center.
   *
   * Only the membership changes: the open row is closed and a new one opened, in one
   * transaction. Enrolments, completions, goals and earned skills belong to the
   * learner and are untouched, so nothing they have learned is lost by moving.
   * This coach loses sight of them straight away; the receiving center gains it.
   */
  async transfer(
    principal: Principal,
    studentId: string,
    toCenterId: string,
  ): Promise<TransferResponse> {
    if (toCenterId === principal.centerId)
      throw new ConflictException('The learner is already in that center.');
    const target = await this.prisma.center.findUnique({
      where: { id: toCenterId },
      select: { id: true, name: true },
    });
    if (!target) throw new NotFoundException('That center does not exist.');

    const movedAt = this.clock.now();
    try {
      await this.prisma.$transaction([
        this.prisma.studentCenterMembership.updateMany({
          where: { studentId, centerId: principal.centerId, leftAt: null },
          data: { leftAt: movedAt },
        }),
        this.prisma.studentCenterMembership.create({
          data: { studentId, centerId: toCenterId, joinedAt: movedAt },
        }),
      ]);
    } catch (error) {
      // Two moves of the same learner at once: the "one open membership" index lets only one
      // win. Say what happened instead of the generic "That already exists."
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ConflictException('This learner has already been moved to another center.');
      throw error;
    }

    return {
      studentId,
      fromCenterId: principal.centerId,
      toCenterId,
      toCenterName: target.name,
      movedAt: movedAt.toISOString(),
    };
  }
}

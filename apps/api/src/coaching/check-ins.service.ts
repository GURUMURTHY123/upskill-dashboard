import { Injectable } from '@nestjs/common';
import type { CheckIn, CreateCheckInRequest } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { Principal } from '../common/types/principal';
import { PrismaService } from '../prisma/prisma.service';

type Row = {
  id: string;
  studentId: string;
  kind: CheckIn['kind'];
  note: string;
  createdAt: Date;
  coach: { id: string; name: string };
};

const toCheckIn = (r: Row): CheckIn => ({
  id: r.id,
  studentId: r.studentId,
  coach: r.coach,
  kind: r.kind,
  note: r.note,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class CheckInsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /** Only this center's notes. A learner's history at a previous center stays there. */
  async list(principal: Principal, studentId: string): Promise<CheckIn[]> {
    const rows = await this.prisma.coachCheckIn.findMany({
      where: { studentId, centerId: principal.centerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { coach: { select: { id: true, name: true } } },
    });
    return rows.map(toCheckIn);
  }

  async create(
    principal: Principal,
    studentId: string,
    input: CreateCheckInRequest,
  ): Promise<CheckIn> {
    const row = await this.prisma.coachCheckIn.create({
      data: {
        studentId,
        coachId: principal.coachId,
        centerId: principal.centerId,
        kind: input.kind,
        note: input.note,
        createdAt: this.clock.now(),
      },
      include: { coach: { select: { id: true, name: true } } },
    });
    return toCheckIn(row);
  }
}

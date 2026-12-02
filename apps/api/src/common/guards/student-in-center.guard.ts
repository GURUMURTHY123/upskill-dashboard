import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { AuthedRequest } from '../types/principal';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * The multi-center rule, enforced in one place: a coach can only touch a learner
 * who currently belongs to the coach's own center.
 *
 * Put on any controller whose routes take `:studentId`. A learner in another
 * center gets 404, not 403, so the API does not even confirm they exist.
 */
@Injectable()
export class StudentInCenterGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const studentId = req.params.studentId;
    if (typeof studentId !== 'string') throw new NotFoundException('Learner not found.');

    const membership = await this.prisma.studentCenterMembership.findFirst({
      where: { studentId, centerId: req.principal.centerId, leftAt: null },
      select: { id: true },
    });
    if (!membership) throw new NotFoundException('Learner not found.');
    return true;
  }
}

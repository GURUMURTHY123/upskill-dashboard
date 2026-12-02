import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC } from '../common/decorators/public.decorator';
import { AuthedRequest } from '../common/types/principal';
import { PrismaService } from '../prisma/prisma.service';

interface TokenPayload {
  sub: string;
}

/**
 * Global guard: every route needs a valid bearer token unless marked @Public().
 *
 * The principal is rebuilt from the database on every request rather than read
 * from the token, so a coach who is removed or moved loses access immediately
 * instead of when their token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = this.extractToken(req.headers.authorization);
    if (!token) throw new UnauthorizedException('Sign in to continue.');

    let payload: TokenPayload;
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Your session has expired. Sign in again.');
    }

    const coach = await this.prisma.coach.findUnique({
      where: { id: payload.sub },
      include: { center: true },
    });
    if (!coach) throw new UnauthorizedException('This account no longer exists.');

    req.principal = {
      coachId: coach.id,
      coachName: coach.name,
      email: coach.email,
      centerId: coach.centerId,
      centerName: coach.center.name,
      centerTimezone: coach.center.timezone,
    };
    return true;
  }

  private extractToken(header: string | undefined): string | null {
    const [scheme, token] = header?.split(' ') ?? [];
    return scheme === 'Bearer' && token ? token : null;
  }
}

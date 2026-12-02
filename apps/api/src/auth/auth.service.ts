import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcryptjs';
import type { Coach, LoginRequest, LoginResponse } from '@upskill/contracts';
import { Principal } from '../common/types/principal';
import { PrismaService } from '../prisma/prisma.service';

// A genuine bcrypt hash of a throwaway string, built once at startup. It is compared
// against when the email is unknown, so "no such user" and "wrong password" cost the
// same time and the endpoint cannot be used to discover which emails have accounts.
const DUMMY_HASH = hashSync('timing-equaliser-not-a-password', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginRequest): Promise<LoginResponse> {
    const coach = await this.prisma.coach.findUnique({
      where: { email },
      include: { center: true },
    });
    const matches = await compare(password, coach?.passwordHash ?? DUMMY_HASH);
    if (!coach || !matches) throw new UnauthorizedException('Email or password is incorrect.');

    const accessToken = await this.jwt.signAsync({ sub: coach.id });
    return { accessToken, coach: this.toCoach(coach, coach.center) };
  }

  me(principal: Principal): Coach {
    return {
      id: principal.coachId,
      name: principal.coachName,
      email: principal.email,
      center: {
        id: principal.centerId,
        name: principal.centerName,
        timezone: principal.centerTimezone,
      },
    };
  }

  private toCoach(
    coach: { id: string; name: string; email: string },
    center: { id: string; name: string; timezone: string },
  ): Coach {
    return {
      id: coach.id,
      name: coach.name,
      email: coach.email,
      center: { id: center.id, name: center.name, timezone: center.timezone },
    };
  }
}

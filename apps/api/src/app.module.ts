import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { ClockModule } from './common/clock/clock.module';
import { validateEnv } from './config/env';
import { SecretsModule } from './config/secrets.module';
import { CoachingModule } from './coaching/coaching.module';
import { CoursesModule } from './courses/courses.module';
import { HealthModule } from './health/health.module';
import { LearnersModule } from './learners/learners.module';
import { MembershipsModule } from './memberships/memberships.module';
import { MetaModule } from './meta/meta.module';
import { PrismaModule } from './prisma/prisma.module';
import { RecommendationsModule } from './recommendations/recommendations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    SecretsModule,
    PrismaModule,
    ClockModule,
    AuthModule,
    HealthModule,
    MetaModule,
    LearnersModule,
    CoursesModule,
    RecommendationsModule,
    CoachingModule,
    MembershipsModule,
  ],
})
export class AppModule {}

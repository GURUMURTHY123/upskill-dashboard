import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from './env';

/**
 * The only way the rest of the app reads configuration.
 *
 * Nothing else touches `process.env` or `ConfigService` directly. That gives one
 * place to see everything the service depends on, grouped by concern and typed,
 * and one place to change if the source of configuration ever moves.
 *
 * Presence and shape are validated once at boot by `validateEnv` (config/env.ts),
 * which lists every problem together and stops the process before it serves a
 * request. By the time this service is injected, every value here is known good.
 */
@Injectable()
export class SecretsService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  private required<K extends keyof Env>(key: K): NonNullable<Env[K]> {
    return this.config.getOrThrow(key, { infer: true }) as NonNullable<Env[K]>;
  }

  get nodeEnv(): Env['NODE_ENV'] {
    return this.required('NODE_ENV');
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get server(): { port: number; corsOrigins: string[] } {
    return {
      port: this.required('PORT'),
      corsOrigins: this.required('CORS_ORIGIN')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    };
  }

  get databaseUrl(): string {
    return this.required('DATABASE_URL');
  }

  get jwt(): { secret: string; expiresIn: string } {
    return { secret: this.required('JWT_SECRET'), expiresIn: this.required('JWT_EXPIRES_IN') };
  }

  /** A pinned "now" for demos and tests, or undefined to use the real clock. */
  get pinnedNow(): string | undefined {
    return this.config.get('APP_NOW', { infer: true });
  }
}

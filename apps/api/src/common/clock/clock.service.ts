import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../../config/env';

/**
 * The single source of "now". Anything that depends on the current time asks this,
 * never `new Date()`, so a demo or a test can pin the time with APP_NOW.
 */
@Injectable()
export class ClockService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  now(): Date {
    const pinned = this.config.get('APP_NOW', { infer: true });
    return pinned ? new Date(pinned) : new Date();
  }
}

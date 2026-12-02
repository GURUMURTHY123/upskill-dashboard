import { Injectable } from '@nestjs/common';
import { SecretsService } from '../../config/secrets';

/**
 * The single source of "now". Anything that depends on the current time asks this,
 * never `new Date()`, so a demo or a test can pin the time with APP_NOW.
 */
@Injectable()
export class ClockService {
  constructor(private readonly secrets: SecretsService) {}

  now(): Date {
    const pinned = this.secrets.pinnedNow;
    return pinned ? new Date(pinned) : new Date();
  }
}

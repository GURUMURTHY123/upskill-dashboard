import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createApp } from './app.factory';
import { Env } from './config/env';

async function bootstrap() {
  const app = await createApp();
  const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`Upskill API listening on http://localhost:${port}/api  (health: /api/health)`, 'Bootstrap');
}

bootstrap();

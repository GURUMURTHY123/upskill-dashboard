import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { createApp } from './app.factory';
import { SecretsService } from './config/secrets';

async function bootstrap() {
  const app = await createApp();
  const { port } = app.get(SecretsService).server;
  await app.listen(port);
  Logger.log(
    `Upskill API listening on http://localhost:${port}/api  (health: /api/health)`,
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.log('error', error);
  Logger.error('Failed to start application:', error instanceof Error ? error.stack : error);
  process.exit(1);
});

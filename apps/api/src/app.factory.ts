import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { SecretsService } from './config/secrets';

/** Builds the app exactly as production does, so tests exercise the real thing. */
export async function createApp(options: { silent?: boolean } = {}): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { logger: options.silent ? false : undefined });
  const secrets = app.get(SecretsService);

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({ origin: secrets.server.corsOrigins });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  return app;
}

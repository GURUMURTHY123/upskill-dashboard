import { INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { SecretsService } from './config/secrets';

/** Builds the app exactly as production does, so tests exercise the real thing. */
export async function createApp(options: { silent?: boolean } = {}): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { logger: options.silent ? false : undefined });
  const secrets = app.get(SecretsService);

  if (!options.silent) {
    const logger = new Logger('HTTP');
    app.use((req: Request, res: Response, next: NextFunction) => {
      const startedAt = Date.now();
      const request = `${req.method} ${req.path}`;
      let completed = false;

      // Log path only; never include query values, request bodies, or credentials.
      logger.log(`API called: ${request}`);
      res.once('finish', () => {
        completed = true;
        const message = `${request} ${res.statusCode} ${Date.now() - startedAt}ms`;
        if (res.statusCode >= 500) logger.error(message);
        else if (res.statusCode >= 400) logger.warn(message);
        else logger.log(message);
      });
      res.once('close', () => {
        if (!completed)
          logger.warn(
            `${request} connection closed before response completed (${Date.now() - startedAt}ms)`,
          );
      });
      next();
    });
  }

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({ origin: secrets.server.corsOrigins });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  return app;
}

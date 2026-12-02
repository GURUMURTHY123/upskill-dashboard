import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { STATUS_CODES } from 'node:http';
import type { ErrorResponse } from '@upskill/contracts';

/**
 * One error shape for the whole API (see ErrorResponse in the contracts library).
 * Known database errors become meaningful HTTP errors; anything unexpected is
 * logged in full and returned as a generic 500 so internals never leak.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    if (body.statusCode >= 500)
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorResponse {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const obj =
        typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : {};
      const message =
        typeof payload === 'string'
          ? payload
          : Array.isArray(obj.message)
            ? obj.message.join('; ')
            : String(obj.message ?? exception.message);
      return {
        statusCode: status,
        error: STATUS_CODES[status] ?? 'Error',
        message,
        ...(Array.isArray(obj.details) ? { details: obj.details as ErrorResponse['details'] } : {}),
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002':
          return this.make(HttpStatus.CONFLICT, 'That already exists.');
        case 'P2025':
          return this.make(HttpStatus.NOT_FOUND, 'Not found.');
        case 'P2003':
          return this.make(HttpStatus.CONFLICT, 'A related record does not exist.');
      }
    }
    return this.make(HttpStatus.INTERNAL_SERVER_ERROR, 'Something went wrong on our side.');
  }

  private make(statusCode: number, message: string): ErrorResponse {
    return { statusCode, error: STATUS_CODES[statusCode] ?? 'Error', message };
  }
}

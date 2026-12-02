import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodType, ZodTypeDef } from 'zod';

/** Validates a request body against a shared contract schema and returns the parsed (and defaulted) value. */
export class ZodValidationPipe<Out> implements PipeTransform<unknown, Out> {
  constructor(private readonly schema: ZodType<Out, ZodTypeDef, unknown>) {}

  transform(value: unknown): Out {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    throw new BadRequestException({
      message: 'Validation failed',
      details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
}

import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

const pipe = new ZodValidationPipe(
  z.object({ note: z.string().trim().min(1), kind: z.enum(['a', 'b']).default('a') }),
);

describe('ZodValidationPipe', () => {
  it('returns parsed, trimmed and defaulted data', () => {
    expect(pipe.transform({ note: '  hi ' })).toEqual({ note: 'hi', kind: 'a' });
  });

  it('throws 400 listing each failing field', () => {
    try {
      pipe.transform({ note: '', kind: 'z' });
      fail('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(BadRequestException);
      const body = (e as BadRequestException).getResponse() as { details: Array<{ path: string }> };
      expect(body.details.map((d) => d.path).sort()).toEqual(['kind', 'note']);
    }
  });
});

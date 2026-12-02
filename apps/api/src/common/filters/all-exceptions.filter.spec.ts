import { ArgumentsHost, ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './all-exceptions.filter';

function run(exception: unknown) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exception, host);
  return {
    code: status.mock.calls[0]![0] as number,
    body: json.mock.calls[0]![0] as Record<string, unknown>,
  };
}

describe('AllExceptionsFilter', () => {
  let logged: jest.SpyInstance;
  beforeEach(() => {
    logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('keeps the status and message of an HttpException', () => {
    expect(run(new NotFoundException('Learner not found.'))).toEqual({
      code: 404,
      body: { statusCode: 404, error: 'Not Found', message: 'Learner not found.' },
    });
  });

  it('passes validation details through', () => {
    const { body } = run(
      new ConflictException({ message: 'bad', details: [{ path: 'x', message: 'y' }] }),
    );
    expect(body.details).toEqual([{ path: 'x', message: 'y' }]);
  });

  it('maps a unique-constraint violation to 409', () => {
    const e = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: 'x',
    });
    expect(run(e).code).toBe(409);
  });

  it('maps a missing record to 404', () => {
    const e = new Prisma.PrismaClientKnownRequestError('gone', {
      code: 'P2025',
      clientVersion: 'x',
    });
    expect(run(e).code).toBe(404);
  });

  it('hides the internals of an unexpected error', () => {
    const { code, body } = run(new Error('password=hunter2 at /srv/secret/path.ts'));
    expect(code).toBe(500);
    expect(JSON.stringify(body)).not.toMatch(/hunter2|secret/);
    // ...but the full detail is still logged for the people who operate the service.
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('hunter2'));
  });
});

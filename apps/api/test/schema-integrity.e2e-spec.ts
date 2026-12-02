import { Prisma, PrismaClient } from '@prisma/client';
import { E2E_DATABASE_URL } from './support/env';
import { reseed } from './support/app';

/**
 * These talk to the database directly, bypassing the API, to prove the schema defends
 * itself. The application is not the only way data can get in, and it should not be the
 * only thing standing between the data and corruption.
 */
describe('schema integrity (enforced by Postgres, not by application code)', () => {
  const prisma = new PrismaClient({ datasourceUrl: E2E_DATABASE_URL });

  beforeAll(() => reseed());
  afterAll(async () => {
    await prisma.$disconnect();
    reseed();
  });

  const code = async (p: Promise<unknown>) => {
    try {
      await p;
      return 'ok';
    } catch (e) {
      return e instanceof Prisma.PrismaClientKnownRequestError
        ? e.code
        : `other: ${(e as Error).message.slice(0, 80)}`;
    }
  };

  describe('a learner belongs to one center at a time', () => {
    it('rejects a second open membership (partial unique index)', async () => {
      expect(
        await code(
          prisma.studentCenterMembership.create({ data: { studentId: 's1', centerId: 'ctr_hyd' } }),
        ),
      ).toBe('P2002');
    });

    it('allows history: a closed membership plus one open one', async () => {
      await prisma.studentCenterMembership.updateMany({
        where: { studentId: 's1', leftAt: null },
        data: { leftAt: new Date() },
      });
      await prisma.studentCenterMembership.create({
        data: { studentId: 's1', centerId: 'ctr_hyd' },
      });
      expect(await prisma.studentCenterMembership.count({ where: { studentId: 's1' } })).toBe(2);
      expect(
        await prisma.studentCenterMembership.count({ where: { studentId: 's1', leftAt: null } }),
      ).toBe(1);
    });

    it('rejects a membership that ends before it begins (CHECK)', async () => {
      const result = await code(
        prisma.studentCenterMembership.create({
          data: {
            studentId: 's3',
            centerId: 'ctr_hyd',
            joinedAt: new Date('2026-10-02'),
            leftAt: new Date('2026-10-01'),
          },
        }),
      );
      expect(result).not.toBe('ok');
    });
  });

  describe('progress cannot be inconsistent', () => {
    it('rejects a completion for a lesson from a different course than its enrolment (composite FK)', async () => {
      // s3 is enrolled in c6; lesson c4-l1 belongs to c4.
      expect(
        await code(
          prisma.lessonCompletion.create({
            data: {
              enrollmentId: 's3-c6',
              courseId: 'c6',
              lessonId: 'c4-l1',
              completedAt: new Date(),
            },
          }),
        ),
      ).toBe('P2003');
    });

    it('rejects a completion whose course does not match the enrolment (composite FK)', async () => {
      expect(
        await code(
          prisma.lessonCompletion.create({
            data: {
              enrollmentId: 's3-c6',
              courseId: 'c4',
              lessonId: 'c4-l1',
              completedAt: new Date(),
            },
          }),
        ),
      ).toBe('P2003');
    });

    it('rejects a completion with no enrolment at all', async () => {
      expect(
        await code(
          prisma.lessonCompletion.create({
            data: {
              enrollmentId: 'ghost',
              courseId: 'c6',
              lessonId: 'c6-l1',
              completedAt: new Date(),
            },
          }),
        ),
      ).toBe('P2003');
    });

    it('rejects completing the same lesson twice', async () => {
      expect(
        await code(
          prisma.lessonCompletion.create({
            data: {
              enrollmentId: 's3-c6',
              courseId: 'c6',
              lessonId: 'c6-l1',
              completedAt: new Date(),
            },
          }),
        ),
      ).toBe('P2002');
    });

    it('accepts a correct completion', async () => {
      expect(
        await code(
          prisma.lessonCompletion.create({
            data: {
              enrollmentId: 's3-c6',
              courseId: 'c6',
              lessonId: 'c6-l6',
              completedAt: new Date(),
            },
          }),
        ),
      ).toBe('ok');
    });
  });

  describe('the catalogue stays sane', () => {
    it('rejects a course that is its own prerequisite (CHECK)', async () => {
      expect(
        await code(
          prisma.coursePrerequisite.create({ data: { courseId: 'c1', prerequisiteId: 'c1' } }),
        ),
      ).not.toBe('ok');
    });
    it('rejects a duplicate prerequisite edge', async () => {
      expect(
        await code(
          prisma.coursePrerequisite.create({ data: { courseId: 'c2', prerequisiteId: 'c1' } }),
        ),
      ).toBe('P2002');
    });
    it('rejects lesson position 0 (CHECK) and a duplicate position', async () => {
      expect(
        await code(prisma.lesson.create({ data: { courseId: 'c1', position: 0, title: 'x' } })),
      ).not.toBe('ok');
      expect(
        await code(prisma.lesson.create({ data: { courseId: 'c1', position: 1, title: 'x' } })),
      ).toBe('P2002');
    });
    it('rejects enrolling the same learner in the same course twice', async () => {
      expect(
        await code(prisma.enrollment.create({ data: { studentId: 's1', courseId: 'c1' } })),
      ).toBe('P2002');
    });
    it('rejects a goal that points at a skill that does not exist', async () => {
      expect(
        await code(
          prisma.studentGoal.create({ data: { studentId: 's1', skillId: 'sk_nonexistent' } }),
        ),
      ).toBe('P2003');
    });
  });
});

/**
 * Seeds the database from the take-home's four JSON files (kept untouched in ./data).
 *
 *   npm run db:seed                 shift all dates so the snapshot is "now"  (default)
 *   npm run db:seed -- --literal    keep the original timestamps exactly
 *
 * What the JSON does NOT contain, and this script adds, so the model can be normalised:
 *   - lessons: the JSON only has counts, so lessons are numbered 1..N per course
 *   - lesson completions: the JSON has "completedLessons: 10, lastActiveAt: X", so the
 *     10 completion timestamps are derived (see spreadCompletions). lastActiveAt is exact.
 *   - skills, two centers, two coaches (demo logins), one sample check-in
 *
 * Re-runnable: it clears the tables it owns and inserts again.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { hashSync } from 'bcryptjs';
import { z } from 'zod';

const prisma = new PrismaClient();
const DATA = join(__dirname, 'data');
const load = <T>(file: string, schema: z.ZodType<T>): T =>
  schema.parse(JSON.parse(readFileSync(join(DATA, file), 'utf8')));

const iso = z.string().datetime({ offset: true });
const students = load(
  'students.json',
  z.array(z.object({ id: z.string(), name: z.string(), goals: z.array(z.string()) })),
);
const courses = load(
  'courses.json',
  z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      skillsTaught: z.array(z.string()),
      prerequisites: z.array(z.string()),
    }),
  ),
);
const enrollments = load(
  'enrollments.json',
  z.array(z.object({ studentId: z.string(), courseId: z.string(), enrolledAt: iso })),
);
const progress = load(
  'progress.json',
  z.array(
    z.object({
      studentId: z.string(),
      courseId: z.string(),
      completedLessons: z.number().int().min(0),
      totalLessons: z.number().int().positive(),
      lastActiveAt: iso,
    }),
  ),
);

/**
 * The moment the seed data describes. The JSON's newest activity is 5 Oct 2026, and
 * Priya's last activity sits ~2.5 days before this, close to the 3-day at-risk line.
 */
const SNAPSHOT = new Date('2026-10-06T10:00:00+05:30');
const literal = process.argv.includes('--literal');
const anchor = process.env.APP_NOW ? new Date(process.env.APP_NOW) : new Date();
const shiftMs = literal ? 0 : anchor.getTime() - SNAPSHOT.getTime();
const at = (isoString: string) => new Date(new Date(isoString).getTime() + shiftMs);

const DAY = 86_400_000;

const SKILL_NAMES: Record<string, string> = {
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  javascript: 'JavaScript',
  react: 'React',
  frontend: 'Frontend',
  data: 'Data',
  dashboards: 'Dashboards',
  product: 'Product',
  'user-research': 'User research',
};
const skillName = (slug: string) =>
  SKILL_NAMES[slug] ?? slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/**
 * N completion times ending exactly at `last`, evenly spaced backwards, never closer
 * than 1 hour or further than 2 days apart, and always after enrolment.
 */
function spreadCompletions(n: number, enrolledAt: Date, last: Date): Date[] {
  if (n === 0) return [];
  const span = last.getTime() - enrolledAt.getTime();
  const step = Math.max(3_600_000, Math.min(2 * DAY, span / n));
  return Array.from({ length: n }, (_, i) => new Date(last.getTime() - (n - 1 - i) * step));
}

async function main() {
  console.log(
    literal
      ? 'Seeding with the original timestamps (--literal).'
      : `Shifting dates by ${(shiftMs / DAY).toFixed(1)} days so the snapshot is ${anchor.toISOString()}.`,
  );

  // Clear in dependency order.
  await prisma.$transaction([
    prisma.coachCheckIn.deleteMany(),
    prisma.lessonCompletion.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.studentGoal.deleteMany(),
    prisma.studentCenterMembership.deleteMany(),
    prisma.coach.deleteMany(),
    prisma.center.deleteMany(),
    prisma.student.deleteMany(),
    prisma.lesson.deleteMany(),
    prisma.coursePrerequisite.deleteMany(),
    prisma.courseSkill.deleteMany(),
    prisma.course.deleteMany(),
    prisma.skill.deleteMany(),
  ]);

  // ---- shared catalogue --------------------------------------------------------------
  const slugs = [
    ...new Set([...courses.flatMap((c) => c.skillsTaught), ...students.flatMap((s) => s.goals)]),
  ].sort();
  await prisma.skill.createMany({
    data: slugs.map((slug) => ({ id: `sk_${slug}`, slug, name: skillName(slug) })),
  });

  await prisma.course.createMany({ data: courses.map((c) => ({ id: c.id, title: c.title })) });
  await prisma.courseSkill.createMany({
    data: courses.flatMap((c) =>
      c.skillsTaught.map((s) => ({ courseId: c.id, skillId: `sk_${s}` })),
    ),
  });
  await prisma.coursePrerequisite.createMany({
    data: courses.flatMap((c) =>
      c.prerequisites.map((p) => ({ courseId: c.id, prerequisiteId: p })),
    ),
  });

  // A course's lesson count is the only thing the JSON says about its lessons.
  const lessonCount = new Map<string, number>();
  for (const p of progress)
    lessonCount.set(p.courseId, Math.max(lessonCount.get(p.courseId) ?? 0, p.totalLessons));
  for (const c of courses) lessonCount.set(c.id, lessonCount.get(c.id) ?? 8); // an unenrolled course still needs lessons
  await prisma.lesson.createMany({
    data: courses.flatMap((c) =>
      Array.from({ length: lessonCount.get(c.id)! }, (_, i) => ({
        id: `${c.id}-l${i + 1}`,
        courseId: c.id,
        position: i + 1,
        title: `Lesson ${i + 1}`,
      })),
    ),
  });

  // ---- per-center --------------------------------------------------------------------
  const blr = { id: 'ctr_blr', name: 'Bengaluru', slug: 'bengaluru', timezone: 'Asia/Kolkata' };
  const hyd = { id: 'ctr_hyd', name: 'Hyderabad', slug: 'hyderabad', timezone: 'Asia/Kolkata' };
  await prisma.center.createMany({ data: [blr, hyd] });

  const passwordHash = hashSync('upskill123', 10); // demo logins only; documented in the README
  await prisma.coach.createMany({
    data: [
      {
        id: 'coach_blr',
        centerId: blr.id,
        email: 'meera@upskill.dev',
        name: 'Meera Iyer',
        passwordHash,
      },
      {
        id: 'coach_hyd',
        centerId: hyd.id,
        email: 'karthik@upskill.dev',
        name: 'Karthik Reddy',
        passwordHash,
      },
    ],
  });

  // ---- learners (travel with the learner) --------------------------------------------
  await prisma.student.createMany({ data: students.map((s) => ({ id: s.id, name: s.name })) });
  await prisma.studentGoal.createMany({
    data: students.flatMap((s) => s.goals.map((g) => ({ studentId: s.id, skillId: `sk_${g}` }))),
  });

  for (const s of students) {
    const first = Math.min(
      ...enrollments.filter((e) => e.studentId === s.id).map((e) => at(e.enrolledAt).getTime()),
    );
    await prisma.studentCenterMembership.create({
      data: { studentId: s.id, centerId: blr.id, joinedAt: new Date(first - DAY) },
    });
  }

  // ---- enrolments and the activity derived from progress.json ------------------------
  for (const e of enrollments) {
    const enrolledAt = at(e.enrolledAt);
    const id = `${e.studentId}-${e.courseId}`;
    await prisma.enrollment.create({
      data: { id, studentId: e.studentId, courseId: e.courseId, enrolledAt },
    });

    const p = progress.find((x) => x.studentId === e.studentId && x.courseId === e.courseId);
    if (!p || p.completedLessons === 0) continue;
    const times = spreadCompletions(p.completedLessons, enrolledAt, at(p.lastActiveAt));
    await prisma.lessonCompletion.createMany({
      data: times.map((completedAt, i) => ({
        enrollmentId: id,
        courseId: e.courseId,
        lessonId: `${e.courseId}-l${i + 1}`,
        completedAt,
      })),
    });
  }

  // ---- one example check-in (seeded demo content), so the log is not empty on first open ----
  await prisma.coachCheckIn.create({
    data: {
      studentId: 's2',
      coachId: 'coach_blr',
      centerId: blr.id,
      kind: 'nudge',
      note: 'Nudged Rohan to pick Building Dashboards back up. Suggested a 20-minute slot this week.',
      createdAt: new Date(SNAPSHOT.getTime() + shiftMs - DAY),
    },
  });

  const counts = {
    students: await prisma.student.count(),
    courses: await prisma.course.count(),
    lessons: await prisma.lesson.count(),
    enrollments: await prisma.enrollment.count(),
    completions: await prisma.lessonCompletion.count(),
    centers: await prisma.center.count(),
    coaches: await prisma.coach.count(),
  };
  console.log('Seeded:', counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

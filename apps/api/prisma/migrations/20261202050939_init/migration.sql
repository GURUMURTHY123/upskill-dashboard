-- CreateEnum
CREATE TYPE "check_in_kind" AS ENUM ('note', 'nudge', 'call');

-- CreateTable
CREATE TABLE "skill" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_skill" (
    "course_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,

    CONSTRAINT "course_skill_pkey" PRIMARY KEY ("course_id","skill_id")
);

-- CreateTable
CREATE TABLE "course_prerequisite" (
    "course_id" TEXT NOT NULL,
    "prerequisite_id" TEXT NOT NULL,

    CONSTRAINT "course_prerequisite_pkey" PRIMARY KEY ("course_id","prerequisite_id")
);

-- CreateTable
CREATE TABLE "lesson" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "center_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach" (
    "id" TEXT NOT NULL,
    "center_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_center_membership" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "center_id" TEXT NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMPTZ(3),

    CONSTRAINT "student_center_membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_check_in" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "coach_id" TEXT NOT NULL,
    "center_id" TEXT NOT NULL,
    "kind" "check_in_kind" NOT NULL DEFAULT 'note',
    "note" VARCHAR(1000) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_check_in_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_goal" (
    "student_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_goal_pkey" PRIMARY KEY ("student_id","skill_id")
);

-- CreateTable
CREATE TABLE "enrollment" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "enrolled_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_completion" (
    "id" TEXT NOT NULL,
    "enrollment_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "completed_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lesson_completion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "skill_slug_key" ON "skill"("slug");

-- CreateIndex
CREATE INDEX "course_skill_skill_id_idx" ON "course_skill"("skill_id");

-- CreateIndex
CREATE INDEX "course_prerequisite_prerequisite_id_idx" ON "course_prerequisite"("prerequisite_id");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_course_id_position_key" ON "lesson"("course_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_id_course_id_key" ON "lesson"("id", "course_id");

-- CreateIndex
CREATE UNIQUE INDEX "center_slug_key" ON "center"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "coach_email_key" ON "coach"("email");

-- CreateIndex
CREATE INDEX "coach_center_id_idx" ON "coach"("center_id");

-- CreateIndex
CREATE INDEX "student_center_membership_center_id_left_at_idx" ON "student_center_membership"("center_id", "left_at");

-- CreateIndex
CREATE INDEX "student_center_membership_student_id_idx" ON "student_center_membership"("student_id");

-- CreateIndex
CREATE INDEX "coach_check_in_student_id_center_id_created_at_idx" ON "coach_check_in"("student_id", "center_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "student_goal_skill_id_idx" ON "student_goal"("skill_id");

-- CreateIndex
CREATE INDEX "enrollment_course_id_idx" ON "enrollment"("course_id");

-- CreateIndex
CREATE UNIQUE INDEX "enrollment_student_id_course_id_key" ON "enrollment"("student_id", "course_id");

-- CreateIndex
CREATE UNIQUE INDEX "enrollment_id_course_id_key" ON "enrollment"("id", "course_id");

-- CreateIndex
CREATE INDEX "lesson_completion_completed_at_idx" ON "lesson_completion"("completed_at");

-- CreateIndex
CREATE INDEX "lesson_completion_enrollment_id_completed_at_idx" ON "lesson_completion"("enrollment_id", "completed_at");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_completion_enrollment_id_lesson_id_key" ON "lesson_completion"("enrollment_id", "lesson_id");

-- AddForeignKey
ALTER TABLE "course_skill" ADD CONSTRAINT "course_skill_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_skill" ADD CONSTRAINT "course_skill_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_prerequisite" ADD CONSTRAINT "course_prerequisite_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_prerequisite" ADD CONSTRAINT "course_prerequisite_prerequisite_id_fkey" FOREIGN KEY ("prerequisite_id") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach" ADD CONSTRAINT "coach_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "center"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_center_membership" ADD CONSTRAINT "student_center_membership_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_center_membership" ADD CONSTRAINT "student_center_membership_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "center"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_check_in" ADD CONSTRAINT "coach_check_in_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_check_in" ADD CONSTRAINT "coach_check_in_coach_id_fkey" FOREIGN KEY ("coach_id") REFERENCES "coach"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_check_in" ADD CONSTRAINT "coach_check_in_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "center"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_goal" ADD CONSTRAINT "student_goal_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_goal" ADD CONSTRAINT "student_goal_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_completion" ADD CONSTRAINT "lesson_completion_enrollment_id_course_id_fkey" FOREIGN KEY ("enrollment_id", "course_id") REFERENCES "enrollment"("id", "course_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_completion" ADD CONSTRAINT "lesson_completion_lesson_id_course_id_fkey" FOREIGN KEY ("lesson_id", "course_id") REFERENCES "lesson"("id", "course_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- Constraints Prisma's schema language cannot express.
-- Appended by hand; `prisma migrate` keeps them as part of this migration.
-- ============================================================================

-- A learner belongs to at most one center at a time. History is kept: moving
-- closes the open row (left_at) and opens a new one.
CREATE UNIQUE INDEX "student_center_membership_one_open_per_student"
  ON "student_center_membership" ("student_id")
  WHERE "left_at" IS NULL;

-- A membership cannot end before it began.
ALTER TABLE "student_center_membership"
  ADD CONSTRAINT "student_center_membership_period_check"
  CHECK ("left_at" IS NULL OR "left_at" >= "joined_at");

-- A course cannot be its own prerequisite.
ALTER TABLE "course_prerequisite"
  ADD CONSTRAINT "course_prerequisite_no_self_edge_check"
  CHECK ("course_id" <> "prerequisite_id");

-- Lessons are numbered from 1.
ALTER TABLE "lesson"
  ADD CONSTRAINT "lesson_position_positive_check"
  CHECK ("position" >= 1);

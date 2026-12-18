# API reference

Base URL `http://localhost:4400/api`. JSON in, JSON out. Every request and response shape is a Zod schema in [`libs/contracts`](../libs/contracts/src), shared with the web app, so this page is a map and the schemas are the truth.

## Authentication

Send `Authorization: Bearer <token>` on every route except `GET /`, `GET /health` and `POST /auth/login`. A token only identifies the coach; their center is read from the database on each request, so removing a coach revokes access immediately.

## Errors

Every error has the same shape:

```json
{
  "statusCode": 422,
  "error": "Unprocessable Entity",
  "message": "Not eligible yet. Complete SQL Fundamentals first."
}
```

A rejected body adds per-field detail:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [{ "path": "email", "message": "Invalid email" }]
}
```

| Status | Meaning                                                                             |
| -----: | ----------------------------------------------------------------------------------- |
|    400 | the body failed validation (see `details`)                                          |
|    401 | no token, a bad or expired token, wrong password, or the coach no longer exists     |
|    404 | not found, **or the learner is in another center** (deliberately indistinguishable) |
|    409 | already exists: already enrolled, or already in that center                         |
|    422 | a rule refused it: the prerequisites are not complete                               |
|    500 | unexpected. The detail is logged server-side and never returned                     |
|    503 | `/health` only: the database is not answering                                       |

## Endpoints

| Method | Path                              | Purpose                                                                                                                                                                                                                                                                                        |
| ------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/`                               | **Public.** A friendly front door at `/api` itself: name, version, and where the health check and sign-in are. Without it, opening the base URL in a browser answers not found and looks like the service is down.                                                                             |
| `GET`  | `/health`                         | **Public.** `{ status, version, uptimeSeconds, checks: { database: "up" \| "down" } }`. `200`, or `503` if the database is down.                                                                                                                                                               |
| `POST` | `/auth/login`                     | `{ email, password }` → `{ accessToken, coach }`. The email is trimmed and lower-cased. Wrong password and unknown email give the same answer, in the same time.                                                                                                                               |
| `GET`  | `/auth/me`                        | the signed-in coach and their center                                                                                                                                                                                                                                                           |
| `GET`  | `/students`                       | **Student picker.** Every learner in the coach's center: goals, earned skills, active days in the last 7, a 7-day activity array, a status (`on-track`, `at-risk`, `idle`), and `movedFrom: { centerName, movedAt } \| null` (the center they last left).                                      |
| `GET`  | `/centers`                        | every center `{ id, name, timezone }`, for the move dialog                                                                                                                                                                                                                                     |
| `GET`  | `/students/:id`                   | one learner, same shape                                                                                                                                                                                                                                                                        |
| `GET`  | `/students/:id/courses`           | **My courses.** Per enrolment: `percent`, `completedLessons`, `totalLessons`, `status` (`completed`, `on-track`, `at-risk`), `daysInactive`, `prerequisitesMet`.                                                                                                                               |
| `GET`  | `/students/:id/courses/available` | courses the learner is not in, eligible first, each with what is blocking it                                                                                                                                                                                                                   |
| `POST` | `/students/:id/enrollments`       | **Enrol.** `{ courseId }` → `201` with the new course row. `404` unknown course, `409` already enrolled, `422` prerequisite incomplete.                                                                                                                                                        |
| `GET`  | `/students/:id/recommendation`    | **Recommend next.** `{ recommendation: { courseId, courseTitle, enrolled, remainingLessons, kind, goalName, target, reason } \| null }`. `kind` is `continue`, `start`, `unlock` or `explore`.                                                                                                 |
| `GET`  | `/students/:id/path`              | **Path to goal.** Per goal: the courses in order, each `completed`, `in-progress`, `ready` or `locked`.                                                                                                                                                                                        |
| `GET`  | `/risk-queue`                     | **Coach queue.** `{ counts, atRisk: [...] }`: at-risk learners most overdue first, each with a one-line `reason`, the stalled course, and the latest check-in.                                                                                                                                 |
| `GET`  | `/students/:id/check-ins`         | this center's notes for the learner, newest first (last 50)                                                                                                                                                                                                                                    |
| `POST` | `/students/:id/check-ins`         | `{ kind: "note" \| "nudge" \| "call", note }`. The note is trimmed, 1 to 1000 characters.                                                                                                                                                                                                      |
| `POST` | `/students/:id/transfer`          | `{ toCenterId }` → `{ studentId, fromCenterId, toCenterId, toCenterName, movedAt }`. Moves the learner; their courses, progress, goals and earned skills go with them, check-ins stay. `409` if they are already there or were just moved by someone else, `404` if the center does not exist. |

Every `/students/:id/...` route is protected by the center guard: a learner outside the coach's center is a `404`.

## Conventions

- Timestamps are ISO-8601 with an offset.
- "Active days" and the activity array are bucketed in the **center's** timezone, as `YYYY-MM-DD` keys, oldest first, ending today.
- Time comes from one injectable clock, which can be pinned with `APP_NOW` for demos and tests.

# Upskill

A learning dashboard for **coaches**: who is on track, who is at risk, and what each learner should do next.

|                                                                    |                                                                |
| ------------------------------------------------------------------ | -------------------------------------------------------------- |
| ![Coach dashboard](docs/screenshots/02-dashboard-desktop.png)      | ![Learner page](docs/screenshots/03-learner-rohan-desktop.png) |
| _Dashboard: the at-risk queue, with the reason and the last note._ | _Learner: recommendation, courses, path to goal, check-ins._   |

NestJS · Prisma · PostgreSQL on the back, React · TypeScript · Tailwind on the front, one repo, one command to run it.

**Contents:** [Run it](#run-it) · [What I built](#what-i-built) · [Feature guide](#feature-guide) · [The rules](#the-rules-and-how-i-read-them) · [Architecture](#architecture) · [Data model](#data-model) · [Multi-center](#multi-center) · [Add-ons and what I left out](#add-ons-and-what-i-chose-not-to-build) · [Seed data](#seed-data) · [Deploying](#deploying) · [Secrets and config](#secrets-and-configuration) · [Testing](#testing) · [Using Claude](#how-i-used-claude)

---

## Run it

**You need:** Node 20.19+ (built on 24), npm, and Docker (for Postgres only).

```bash
git clone https://github.com/GURUMURTHY123/upskill-dashboard.git && cd upskill-dashboard
npm run setup      # creates .env, installs, starts Postgres, migrates, seeds
npm run dev        # API on :4400, web on :5173
```

Open **http://localhost:5173** and sign in:

| Coach         | Email                 | Password     | Center    | Sees                                                               |
| ------------- | --------------------- | ------------ | --------- | ------------------------------------------------------------------ |
| Meera Iyer    | `meera@upskill.dev`   | `upskill123` | Bengaluru | the three seeded learners                                          |
| Karthik Reddy | `karthik@upskill.dev` | `upskill123` | Hyderabad | nobody, until a learner is moved here ([see below](#multi-center)) |

Health check: `GET http://localhost:4400/api/health` (public; `200` when the database answers, `503` when it does not).

| Port | What                                                               |
| ---- | ------------------------------------------------------------------ |
| 5173 | web (Vite; proxies `/api` to the API)                              |
| 4400 | API                                                                |
| 5438 | PostgreSQL (not 5432, so it cannot clash with one you already run) |

<details>
<summary><b>Other commands, and if something goes wrong</b></summary>

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| `npm test`                | unit and component tests (no database needed)                    |
| `npm run test:e2e`        | API integration tests against a real, separate Postgres database |
| `npm run typecheck`       | TypeScript across the API and web                                |
| `npm run lint`            | ESLint                                                           |
| `npm run build`           | production build of everything                                   |
| `npm run db:seed`         | re-seed (wipes and rebuilds the demo data; dates shifted to now) |
| `npm run db:seed:literal` | re-seed with the take-home's original timestamps                 |
| `npm run db:reset`        | drop everything, re-migrate, re-seed                             |
| `npm run db:down`         | stop Postgres                                                    |

| Problem                                                                   | Fix                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm install` cannot download packages (registry or authentication error) | The repo's `.npmrc` already points npm at the public registry (`registry.npmjs.org`), so no setup is needed. If you still see an error, check that no environment variable or global npm setting overrides it, or run `npm install --registry=https://registry.npmjs.org/`. |
| npm warns about install scripts                                           | npm 11 blocks them by default. The three Prisma packages that need one are approved in `package.json` (`allowScripts`).                                                                                                                                                     |
| `connect ECONNREFUSED :5438`                                              | Postgres is not running: `npm run db:up`.                                                                                                                                                                                                                                   |
| Everything looks "at risk" after a few days                               | The seed shifts dates to the moment you seed. Re-run `npm run db:seed`.                                                                                                                                                                                                     |

</details>

---

## What I built

Everything in the brief, mapped to where it lives.

| Requirement                | Where to look                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **1. Student picker**      | `/learners`: goals, earned skills and active days in the last 7 days, plus a 7-day sparkline                       |
| **2. My courses**          | learner page: percent complete, and **on-track / at-risk** (inactive for _more than_ 3 days)                       |
| **3. Recommend next**      | learner page: one top course and a one-sentence reason, from prerequisites and goals                               |
| **4. Enroll**              | "Enroll" buttons; the screen updates immediately, and refusals explain themselves                                  |
| **5. Seed, states, phone** | 3 seeded learners; loading, empty and error states in every section; layouts tested at 390 px wide                 |
| **Normalised schema**      | 13 tables, no JSON as source of truth ([data model](#data-model))                                                  |
| **Multi-center**           | shared vs per-center vs travels-with-the-learner, and enforced, not just described ([multi-center](#multi-center)) |
| **Health endpoint**        | `GET /api/health`                                                                                                  |
| **Add-ons**                | at-risk queue, path to goal, check-in log, activity sparkline                                                      |

---

## Feature guide

What each part of the product is, who it is for, and why it exists. Coaches are the users: they sign in, look after the learners in their center, and decide who needs attention.

### Dashboard: the at-risk queue

**What it is.** The home page. Three clickable counts across the whole center (at risk, on track, not started) open the learner list filtered to that status, then a list of every learner who has gone quiet, most overdue first.

**Why it exists.** A coach looks after many learners and cannot open each one to see who is struggling. This answers "who do I need to talk to today?" in one glance. Each row says _why_ the learner is on the list in plain words ("No activity in Building Dashboards for 7 days; 25% complete"), shows their week as a small bar chart, and shows the last note a coach wrote, so you can see what has already been tried.

**What you can do.** **Check in** jumps straight to that learner's check-in box with the cursor ready; **Open** goes to their page.

### Learners: the student picker

**What it is.** A list of every learner in your center. Each card shows who they are, their **goals** (skills they want), their **earned skills** (skills they have), how many of the last 7 days they were **active**, a seven-bar **sparkline** of lessons per day, and a status badge.

**Why it exists.** To choose who to look at, with enough context that you often do not need to open them. On a wide screen the list stays on the left while you read a learner on the right; on a phone the list is the page and choosing someone replaces it.

### A learner's page

One learner, in sections, top to bottom.

**Recommended next.** One course and one sentence about why, built from the learner's goals and which courses unlock which. For Aisha, who wants React: _"Finish JavaScript Essentials (2 lessons left) to unlock React Basics, which teaches React."_ If the recommended course is not yet theirs, an **Enroll** button appears.

**My courses.** Every course the learner is in, with percent complete, lessons done, and a status: **Completed**, **On track**, or **At risk** (no lesson finished for more than 3 days). An at-risk course says how long it has been quiet and suggests a check-in. If a learner joined a course before finishing its prerequisite, the card says so.

**Path to goal.** For each goal, the courses between the learner and that skill, in order. Each step is _completed_, _in progress_, _ready to start_ or _locked_. It turns "why was I recommended this?" into something you can see: the route, and where they are on it.

**Enroll in a course.** The courses a learner could join, joinable ones first. A course whose prerequisite is unfinished shows "Finish X first" instead of a button. When you enrol, the course moves into _My courses_ straight away and you get a confirmation; if the rules refuse (for example a missing prerequisite) you are told why and nothing changes.

### Moving a learner to another center

**What it is.** A **Move to another center** button at the bottom of a learner's header. It opens a dialog with the other centers and says, before anything happens, what moves and what stays: _"Rohan's courses, lesson progress, activity, goals and earned skills move with them, unchanged. Your check-in notes stay in Bengaluru. After the move, Rohan leaves your list."_ Confirming moves them, shows "Rohan Mehta moved to Hyderabad" and returns to the learner list, which no longer includes them. If the server refuses (for example someone else moved them a moment earlier) the dialog stays open with the reason and nothing changes.

**In the new center** the learner arrives with the same courses, percentages, activity, status and earned skills, and the header says where they came from: _"Moved here from Bengaluru on 10 Dec 2026. Their progress came with them."_ The check-in log starts empty (see [multi-center](#multi-center) for why).

### Coach check-ins

**What a check-in is.** A short, dated record of something a coach did or noticed about a learner. There are three kinds:

| Kind      | Use it for                                 | Example                                                   |
| --------- | ------------------------------------------ | --------------------------------------------------------- |
| **Note**  | Something you observed or decided          | "Struggling with joins; plans to revisit on the weekend." |
| **Nudge** | A prompt you sent to get them moving again | "Messaged Rohan to pick Building Dashboards back up."     |
| **Call**  | A conversation you had                     | "Called Rohan. He was travelling. Rebooked for Thursday." |

**Why it exists.** The dashboard can tell a coach that Rohan has been silent for 7 days. It cannot tell them what happened next. Without a record, three things go wrong: two coaches nudge the same learner twice, nobody knows whether a quiet learner has already been contacted, and a coach who covers for a colleague starts from nothing. A check-in log closes the loop: **spot the problem, act on it, write down what you did, see it next time.**

**How it works.** On a learner's page, choose a kind, write the note (1 to 1000 characters), and save. It appears at the top of that learner's history with your name and the time. The _most recent_ check-in also shows on that learner's row in the at-risk queue, so the next person sees what was last done without opening anything.

**Who can see it.** Only coaches in the **same center**. A check-in belongs to the center that wrote it, so if a learner moves to another center, the new coach starts with a clean log (see [multi-center](#multi-center)). The form says so: _"Only coaches in your center can see this."_

**What it is not.** It does not send anything. A "nudge" records that you nudged someone; sending the message is a separate system (listed under [not built](#add-ons-and-what-i-chose-not-to-build)).

### The activity sparkline

Seven small bars, one per day, oldest to newest, each as tall as the number of lessons finished that day. Quiet days show a faint stub so the week still reads as a week. It appears in the picker, in the queue and on the learner's page, and is described in words for screen readers. It shows at a glance whether a learner is steadily active, bursty, or has stopped, which a single number ("2 of 7 days") cannot.

### Signing in, and who sees what

Coaches sign in with an email and password. You only ever see the learners in **your** center; asking for anyone else's returns "not found". Signing out removes the saved session and wipes every cached answer in the app, so the next person at the same screen never sees the previous coach's learners.

---

## The rules, and how I read them

The brief gives two rules and a few phrases that can be read two ways. Every threshold is one named constant in [`libs/domain/src/rules.ts`](libs/domain/src/rules.ts), so a product decision is a one-line change.

| Rule                     | How it is implemented                                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **A skill is earned**    | when the course teaching it is **≥ 80%** complete. Exactly 80% counts. A skill taught by several courses is earned once any reaches the bar. |
| **A course is eligible** | only when **every prerequisite is complete**.                                                                                                |
| **At risk**              | inactive for **more than** 3 days: strictly greater than 72 hours. Exactly 72 hours is still on track.                                       |
| **Active days (last 7)** | distinct **calendar days** with at least one completed lesson, in the learner's center timezone.                                             |

Where the brief is ambiguous, I chose and wrote it down:

| Ambiguity                                                          | My reading, and why                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Does "complete" for a prerequisite mean 80% (like skills) or 100%? | **100%.** The brief uses a different word ("complete", not "at least 80%") in a different rule. It is separate constant (`PREREQUISITE_COMPLETE_MIN_RATIO`), so switching to 80% is one line. A test proves 90% earns the skill but still does not unlock the next course. |
| The seed has Aisha enrolled in React Basics with JavaScript at 83% | Under the 100% reading she is enrolled **ahead of** a prerequisite. I did not hide that: the course shows "Enrolled ahead of the prerequisite. Finish JavaScript Essentials to unlock the rest", and the recommendation is to finish JavaScript.                           |
| "Inactive" for a course the learner has not started                | Measured from **enrolment**, so someone who enrols and never opens the course is still flagged.                                                                                                                                                                            |
| Is a _completed_ course ever at risk?                              | No. Finished courses are "Completed", never "At risk", however old.                                                                                                                                                                                                        |
| Learner-level status                                               | **At risk if any course in progress is at risk**; "idle" if nothing is in progress. A coach would rather see a false alarm than miss one.                                                                                                                                  |
| "Last 7 days" for active days                                      | Today and the six days before it, as calendar days in the center's timezone (so a lesson at 00:30 IST counts as that IST day, not the previous UTC day).                                                                                                                   |

**Recommend next** scores every course, enrolled or not (`libs/domain/src/recommend.ts`). For each goal the learner has not earned, it finds the courses that teach it, then walks back along unmet prerequisites to the first course the learner can act on today. Closer to the goal, already under way, and nearly finished all score higher. Ties break by course id, so it is deterministic.

On the three seeded learners it says: **Aisha**: finish JavaScript Essentials (2 lessons left) to unlock React Basics. **Rohan**: continue Building Dashboards. **Priya**: continue User Research 101. Every one is a plain sentence a coach can read aloud.

---

## Architecture

```text
upskill-dashboard/
├── apps/
│   ├── api/                NestJS + Prisma
│   │   ├── prisma/         schema.prisma, migrations, seed/ (the take-home's JSON, untouched)
│   │   ├── preBuild/       fetch-secrets.ts  (Secrets Manager -> .env)
│   │   ├── profile/        non-secret per-environment defaults
│   │   ├── src/
│   │   │   ├── auth/ health/ learners/ courses/ recommendations/ coaching/ memberships/   one module per feature
│   │   │   ├── learning/   the shared read model every feature builds on
│   │   │   ├── common/     guards, pipes, filters, clock, decorators
│   │   │   └── config/     env validation + SecretsService
│   │   └── test/           integration tests (real Postgres)
│   └── web/                React + Vite + Tailwind (static files, not containerised)
│       └── src/
│           ├── features/   auth, learners, courses, recommendations, path, queue, checkins
│           ├── components/ ui/ (design system) and layout/
│           └── lib/        api client, query keys, formatting
├── docker/                 Dockerfile.api and its entrypoint (the API image)
└── libs/
    ├── domain/             pure business rules. No database, no framework.
    └── contracts/          Zod schemas for every request and response, shared by api and web
```

```mermaid
flowchart LR
  subgraph Browser
    UI["React SPA<br/>TanStack Query · Router · Tailwind"]
  end
  subgraph API["NestJS API"]
    direction TB
    AUTH["JwtAuthGuard<br/>(rebuilds the coach from the DB)"]
    SCOPE["StudentInCenterGuard<br/>(404 for another center)"]
    CTRL["Controllers<br/>(Zod-validate the body)"]
    SVC["Feature services"]
    LEARN["LearningService<br/>+ Repository"]
    AUTH --> SCOPE --> CTRL --> SVC --> LEARN
  end
  DOMAIN[("libs/domain<br/>the rules")]
  CONTRACTS[("libs/contracts<br/>the shapes")]
  DB[("PostgreSQL")]

  UI -- "/api (JSON)" --> AUTH
  LEARN --> DB
  SVC --> DOMAIN
  CTRL -. imports .-> CONTRACTS
  UI -. imports .-> CONTRACTS
```

**The three decisions that shape it:**

1. **The rules are a library with no dependencies** (`libs/domain`). The 80% bar, the 3-day line, eligibility, the recommender and the activity buckets are pure functions over plain data. Progress, recommendations and the coach queue all call the _same_ functions, so the rule exists once. It has 53 tests and runs in about a second with no database.
2. **The contract is code** (`libs/contracts`). Request and response shapes are Zod schemas. The API validates inputs with them; the web app parses every response with them. If they drift apart, the UI refuses the data loudly instead of rendering something half wrong.
3. **Center scoping lives in one guard**, not in each query ([multi-center](#multi-center)).

**A request, end to end** (enrolling):

```mermaid
sequenceDiagram
  participant UI as Web
  participant API as API
  participant D as domain
  participant DB as Postgres
  UI->>API: POST /students/s3/enrollments {courseId}
  API->>API: JWT guard builds the coach. Center guard: 404 if the learner is not in their center
  API->>DB: load catalogue + this learner's facts
  API->>D: arePrerequisitesMet(...)
  alt prerequisite incomplete
    API-->>UI: 422 "Not eligible yet. Complete SQL Fundamentals first."
  else eligible
    API->>DB: INSERT enrollment (unique on student + course)
    API-->>UI: 201 the new course row
    UI->>UI: put the row in the cache now, then refresh what it affects
  end
```

**Adding a feature** follows the same path every time, which is the point of the layout. Say a coach wants a "streak":

1. the rule, as a pure function with tests, in `libs/domain`
2. the new field, in a schema in `libs/contracts`
3. map it in `apps/api/src/learning/mappers.ts` (or a new feature module that injects `LearningService`)
4. a component in `apps/web/src/features/...` and a hook that calls it
5. add its query key to `lib/query-keys.ts` and invalidate it where it changes

Nothing needs to be re-plumbed, because each layer knows only the one below it.

---

## Data model

Normalised: **13 tables**. Nothing is stored twice, and nothing derivable is stored.

```mermaid
erDiagram
  SKILL ||--o{ COURSE_SKILL : "taught by"
  COURSE ||--o{ COURSE_SKILL : teaches
  COURSE ||--o{ COURSE_PREREQUISITE : requires
  COURSE ||--o{ LESSON : contains
  COURSE ||--o{ ENROLLMENT : "enrolled in"

  CENTER ||--o{ COACH : employs
  CENTER ||--o{ STUDENT_CENTER_MEMBERSHIP : "has (history)"
  CENTER ||--o{ COACH_CHECK_IN : "owns notes"

  STUDENT ||--o{ STUDENT_CENTER_MEMBERSHIP : "belongs to"
  STUDENT ||--o{ STUDENT_GOAL : wants
  SKILL ||--o{ STUDENT_GOAL : "is wanted"
  STUDENT ||--o{ ENROLLMENT : takes
  STUDENT ||--o{ COACH_CHECK_IN : "is written about"
  COACH ||--o{ COACH_CHECK_IN : writes

  ENROLLMENT ||--o{ LESSON_COMPLETION : records
  LESSON ||--o{ LESSON_COMPLETION : "completed as"
```

### Tables, keys and relationships

**Shared across every center** (one copy, the catalogue):

| Table                 | Primary key                    | Notes                                                                                          |
| --------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------- |
| `skill`               | `id` (unique `slug`)           | a goal and a taught skill are the same thing, so "who is learning React" is a join, not a scan |
| `course`              | `id`                           |                                                                                                |
| `course_skill`        | `(course_id, skill_id)`        | many-to-many: which skills a course teaches                                                    |
| `course_prerequisite` | `(course_id, prerequisite_id)` | a directed edge in the course graph. `CHECK course_id <> prerequisite_id`                      |
| `lesson`              | `id`                           | unique `(course_id, position)`; `position >= 1`; unique `(id, course_id)` for the composite FK |

**Per center** (belongs to one center):

| Table                       | Primary key | Foreign keys                          | Notes                                                                                                    |
| --------------------------- | ----------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `center`                    | `id`        |                                       | `timezone` (IANA): "active days" and the sparkline bucket in this zone                                   |
| `coach`                     | `id`        | `center_id`                           | unique `email`; bcrypt `password_hash`                                                                   |
| `student_center_membership` | `id`        | `student_id`, `center_id`             | **history**: `joined_at`, nullable `left_at`. Partial unique index: one open row per learner (see below) |
| `coach_check_in`            | `id`        | `student_id`, `coach_id`, `center_id` | a note belongs to the center that wrote it                                                               |

**Travels with the learner** (stays with them when they move):

| Table               | Primary key              | Foreign keys                                                                     | Notes                                                                           |
| ------------------- | ------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `student`           | `id`                     |                                                                                  |                                                                                 |
| `student_goal`      | `(student_id, skill_id)` | `student_id`, `skill_id`                                                         |                                                                                 |
| `enrollment`        | `id`                     | `student_id`, `course_id`                                                        | unique `(student_id, course_id)`; unique `(id, course_id)` for the composite FK |
| `lesson_completion` | `id`                     | `(enrollment_id, course_id)` → `enrollment`; `(lesson_id, course_id)` → `lesson` | unique `(enrollment_id, lesson_id)`. **The only activity record.**              |

### Progress is derived, never stored

`lesson_completion` is the single source of truth. One table answers three questions:

| Question            | Derived as                                          |
| ------------------- | --------------------------------------------------- |
| Percent complete    | `count(completions) / count(lessons in the course)` |
| Last active         | `max(completed_at)`                                 |
| Active days, last 7 | `count(distinct local date of completed_at)`        |

The alternative, a `completed_lessons` counter next to a `last_active_at` column, is what the take-home's JSON does. It is easy to seed and it can disagree with itself; this cannot.

### The database defends itself

The application is not the only way data can get in, so these are constraints in Postgres, not checks in code. [`schema-integrity.e2e-spec.ts`](apps/api/test/schema-integrity.e2e-spec.ts) attacks each one directly and confirms it holds.

| Guarantee                                                                    | Mechanism                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| A learner is in at most one center at a time                                 | **partial unique index** on `student_center_membership(student_id) WHERE left_at IS NULL` |
| A membership cannot end before it starts                                     | `CHECK`                                                                                   |
| A completion cannot name a lesson from a different course than its enrolment | **two composite foreign keys** on `lesson_completion`                                     |
| A completion cannot exist without an enrolment                               | the same foreign key                                                                      |
| A lesson cannot be completed twice                                           | unique `(enrollment_id, lesson_id)`                                                       |
| A learner cannot enrol in the same course twice                              | unique `(student_id, course_id)`. This also closes the double-click race.                 |
| A course cannot require itself                                               | `CHECK`                                                                                   |
| Lessons are numbered from 1, once each                                       | `CHECK` + unique `(course_id, position)`                                                  |

The hand-written constraints are in the migration SQL (Prisma's schema language cannot express them), appended to `init`.

> **Known gap, stated plainly:** a _cycle_ in the course graph (A requires B requires A) is not prevented by the database. The domain code is cycle-safe (tested), so it cannot hang, but nothing stops bad catalogue data being entered. Preventing it needs a trigger; I judged that out of proportion here.

---

## Multi-center

> _Today we have one org. Later we will run several centers. Show what is shared and what is per-center. A coach must see only their center. A learner must be able to move._

| Layer                 | What lives there                                              | Moves with a learner?       |
| --------------------- | ------------------------------------------------------------- | --------------------------- |
| **Shared**            | skills, courses, lessons, prerequisites                       | n/a, there is one catalogue |
| **Per center**        | the center, its coaches, **memberships**, **coach check-ins** | no, stays with the center   |
| **Travels with them** | the learner, goals, enrolments, lesson completions            | **yes, all of it**          |

**A coach sees only their center.** `StudentInCenterGuard` is applied to every route that takes `:studentId`. It checks for an _open membership_ in the coach's center and otherwise answers **404, not 403**, so the API does not even confirm another center's learner exists. List endpoints go through the same membership. The coach's center comes from the **database on every request**, not from the token, so removing a coach cuts access immediately instead of when their token expires.

**A learner can move.** `POST /api/students/:id/transfer` closes the open membership (`left_at`) and opens a new one in a single transaction. That is the whole change: the learner's enrolments, progress, goals and earned skills are untouched, so nothing they learned is lost by moving. History is kept, not overwritten, and the learner summary carries `movedFrom` (the center they last left, and when) so the new coach can see the progress was earned elsewhere. If two moves of the same learner race, the "one open membership" index lets one win and the other gets `409 "This learner has already been moved to another center."`

**One deliberate decision: coaching notes do not follow the learner.** A check-in belongs to the center that wrote it. After a transfer the new coach starts with a clean log. That is a product call (a note about a learner's circumstances is not automatically the next center's to read), and it is a one-line change if the product disagrees.

**Try it:** sign in as Meera, open Rohan, click **Move to another center** and pick Hyderabad. Rohan leaves her list and opening him again says he is not in her center (404). Sign in as Karthik and Rohan is there, still at risk, with his courses and 25% progress intact, a "Moved here from Bengaluru" line, and no notes. The same move from the command line: [`multi-center.e2e-spec.ts`](apps/api/test/multi-center.e2e-spec.ts) runs this whole story against a real database.

```bash
# sign in as Meera and keep the token
TOKEN=$(curl -s localhost:4400/api/auth/login -H 'content-type: application/json' \
  -d '{"email":"meera@upskill.dev","password":"upskill123"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["accessToken"])')

# move Rohan (s2) to Hyderabad
curl -X POST localhost:4400/api/students/s2/transfer \
  -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"toCenterId":"ctr_hyd"}'
```

The move is a coach action on the learner's page (`GET /api/centers` fills the dialog). There is still no center-admin UI for creating centers or coaches; the brief says a full multi-tenant UI is not required.

**What this design does not do yet:** coaches belong to exactly one center; a transfer is initiated by the sending center (there is no receiving-side approval); centers share one catalogue (per-center course variations would need a `center_course` table). Each is a natural extension and none requires changing what exists.

---

## Add-ons, and what I chose not to build

I picked add-ons that form **one workflow** rather than three unrelated features: _find the problem, understand it, act on it._

| Add-on                  | What it does                                                                                                     | Why                                                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Coach at-risk queue** | The dashboard: every at-risk learner in the center, most overdue first, with the reason and the last note        | It is the job the brief names ("a fast view of who is at risk"). Everything else is learner-by-learner; this is not. |
| **Path to goal**        | For each goal, the courses between here and there, with a state per step (completed, in progress, ready, locked) | Makes the recommendation _explainable_ instead of magic, and the only feature that uses the course graph as a graph. |
| **Coach check-in log**  | A coach records a note, nudge or call against a learner, with history                                            | Closes the loop. A dashboard that only shows problems is a to-do list nobody can tick.                               |
| **Activity sparkline**  | Seven bars for the last seven days, in the picker, the queue and the profile                                     | Nearly free once completions are a table, and it shows _how_ at-risk a learner is at a glance.                       |

**What I deliberately did not build**, and why:

| Not built                                 | Reason                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| A course catalogue, browse or search      | The brief says not to. "Enrol in a course" lists only what a learner can join and what is blocking the rest.                   |
| A lesson player, or marking lessons done  | This dashboard _reads_ progress; it does not deliver learning. Progress comes from the seed.                                   |
| Learner login or self-service             | The brief is coach-facing. Auth has a clean seam (the `Principal`), so a learner principal could be added.                     |
| Email or push notifications for nudges    | Half-built in two days is worse than absent. The check-in log records the nudge; sending it is a separate system.              |
| Bulk enrol, streaks, badges, leaderboards | Convenience and gamification that do not change what a coach decides.                                                          |
| Admin CRUD for centers, coaches, courses  | Out of scope; the schema supports it.                                                                                          |
| Pagination, search in the picker          | Three learners today. At hundreds, the picker and queue need it (the queries are already set-based, not N+1).                  |
| Rate limiting on login                    | Would belong at the edge or a gateway in a real deployment. Login does equalise timing so it cannot reveal which emails exist. |

---

## Seed data

The take-home's four JSON files are in [`apps/api/prisma/seed/data/`](apps/api/prisma/seed/data/), **byte-for-byte unmodified** (verified by checksum against the zip). The seed validates them with Zod, then loads them into the normalised schema.

**What the JSON does not contain, and the seed therefore adds.** I would rather say this than have it discovered:

| Added                        | Why, and how                                                                                                                                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Lessons**                  | The JSON only has counts (`totalLessons`). Lessons are numbered 1..N per course, titled "Lesson N".                                                                                                                                                                                                          |
| **Lesson completions**       | The JSON says "10 lessons done, last active X". A normalised model needs 10 rows, so the seed **derives** their timestamps: spaced back from `lastActiveAt` (at most 2 days apart, always after enrolment). **`lastActiveAt` and the counts are exact**; the earlier timestamps are plausible, not recorded. |
| **Skills**                   | The union of `skillsTaught` and goals, with display names.                                                                                                                                                                                                                                                   |
| **Two centers, two coaches** | Bengaluru (holds the 3 learners) and Hyderabad (holds none), so the isolation rule has something to be isolated from. Demo passwords above.                                                                                                                                                                  |
| **One example check-in**     | So the log is not empty on first open. It is seeded demo content.                                                                                                                                                                                                                                            |

I did **not** invent extra students or courses.

**Dates.** The JSON describes early October 2026; run later, every learner would read as "at risk" and the dashboard would look broken. So by default the seed **shifts every timestamp by one constant** so the snapshot lands on the moment you seed. Relative gaps, and so every on-track and at-risk outcome, are preserved. To see the data exactly as supplied:

```bash
npm run db:seed:literal
# then set APP_NOW="2026-10-06T10:00:00+05:30" in .env and restart the API
```

That pinned moment is chosen so the seed's boundary case shows: Priya last did a lesson about **2.5 days** before it, just inside the 3-day line, while Rohan is **7 days** out.

---

## Deploying

The two halves deploy **separately**, and they are different kinds of thing.

| Half         | What it is                                                                                                 | How to ship it                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Frontend** | Static files (HTML, CSS, JavaScript). Vite is only the _build_ tool; nothing from Vite runs in production. | Build once, upload the folder to any static host. **No Docker.**     |
| **Backend**  | A Node process that needs a Postgres database and secrets.                                                 | A Docker image, run on any container platform.                       |
| **Database** | PostgreSQL                                                                                                 | A managed Postgres service (or the Compose container for local use). |

### Frontend: static files, no container

```bash
npm run build -w @upskill/web     # writes apps/web/dist/
```

Upload `apps/web/dist/` to any static host (Netlify, Vercel, Cloudflare Pages, S3 with CloudFront, GitHub Pages, nginx). Two settings matter:

1. **Single-page-app fallback.** Routes like `/learners/s2` exist only in JavaScript, so the host must serve `index.html` for any path that is not a real file (in Netlify's terms, a rewrite of `/*` to `/index.html`). Without it, refreshing on a deep link is a 404.
2. **Where the API is.** By default the app calls `/api` on its own origin, which works when the host forwards `/api` to the backend. If the API is on a different host, set it when you build:

   ```bash
   VITE_API_BASE_URL=https://api.example.com/api npm run build -w @upskill/web
   ```

   and set `CORS_ORIGIN` on the backend to the frontend's address (below).

To run the frontend locally instead, `npm run dev:web` (Vite dev server, port 5173). That is all "running the frontend" needs.

### Backend: a Docker image

[`docker/Dockerfile.api`](docker/Dockerfile.api) builds the API in three stages, so the final image carries only what runs. It installs production dependencies only, **runs as a non-root user**, has a health check on `/api/health`, and applies pending database migrations on start (set `SKIP_MIGRATIONS=1` if you run them as a separate deploy step).

```bash
# the API and a Postgres, in containers (API on :4401, so it can sit beside `npm run dev`)
docker compose --profile app up -d --build
npm run db:seed                                   # demo data, once (see the warning below)

# the frontend on Vite, talking to the containerised API
VITE_API_PROXY=http://127.0.0.1:4401 npm run dev:web
```

To deploy the image, build it, push it to a registry, and run it on any container platform (ECS, Cloud Run, Fly.io, Render, Railway, a VM running Docker):

```bash
docker build -f docker/Dockerfile.api -t upskill-api .
```

Environment for a real deployment:

| Variable       | Set it to                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------- |
| `NODE_ENV`     | `production` (this also requires a `JWT_SECRET` of 32+ characters)                                |
| `DATABASE_URL` | your managed Postgres connection string                                                           |
| `JWT_SECRET`   | a long random value from your secret manager. **Never the demo default in `docker-compose.yml`.** |
| `CORS_ORIGIN`  | the exact address of the frontend, e.g. `https://app.example.com` (comma-separated for several)   |
| `PORT`         | the port your platform expects (default `4400`)                                                   |

Point your platform's health check at **`GET /api/health`**: it returns `503` when the database is unreachable, so traffic is held back until the service can really answer.

> **`npm run db:seed` wipes the tables it fills.** It is for demo data. Never point it at a database holding real data.

Before this faces real users you would also add: HTTPS (terminate TLS at the platform or a load balancer), secrets from a manager rather than plain variables (see [secrets](#secrets-and-configuration)), and rate limiting on login at the edge.

**What was verified, and what was not:** I built the image, ran it against a real Postgres, and confirmed the migrations applied on start, it ran as a non-root user, the health check passed, and sign-in and data calls worked. I ran the frontend on Vite against that container in a real browser, including loading a deep link cold and a hard refresh, and checked that a foreign origin is refused by CORS. I did **not** deploy to a real cloud or static host, so no live URL exists, and I did not test TLS.

---

## Secrets and configuration

Configuration follows one rule: **nothing reads `process.env` except `config/`.** Everything else injects `SecretsService`, which exposes typed, grouped values (`jwt`, `server`, `databaseUrl`, `pinnedNow`).

- **Validated at boot.** `validateEnv` (Zod) checks every variable and reports _all_ problems together, then the process refuses to start. A missing `JWT_SECRET` fails the deploy, not the first login. In production the secret must be at least 32 characters.
- **Local:** `npm run setup` copies [`.env.example`](.env.example) to `.env`. Those values are development defaults, not secrets.
- **Deployed:** `npm run secrets:fetch -w @upskill/api` writes `.env` from, in order of precedence:
  1. variables already set on the process (the platform can always override)
  2. a JSON secret in **AWS Secrets Manager** (`AWS_SECRET_NAME`)
  3. `profile/<NODE_ENV>.env`, non-secret defaults for that environment
  4. `profile/common.env`, defaults for all

  AWS credentials come from the standard provider chain (an IAM role, SSO), so **no long-lived keys live in the repo or an image**. The script prints variable _names_ only, never values, writes the file `0600`, and refuses to overwrite without `--force`.

| Variable         | Required | Default                 | Notes                                    |
| ---------------- | -------- | ----------------------- | ---------------------------------------- |
| `DATABASE_URL`   | yes      |                         | Postgres connection string               |
| `JWT_SECRET`     | yes      |                         | 16+ chars (32+ in production)            |
| `JWT_EXPIRES_IN` | no       | `8h`                    |                                          |
| `PORT`           | no       | `4400`                  |                                          |
| `CORS_ORIGIN`    | no       | `http://localhost:5173` | comma-separated list                     |
| `APP_NOW`        | no       | the real clock          | pin "now" (ISO-8601) for demos and tests |

`.env` is git-ignored. The only committed env files are `.env.example` and the non-secret `profile/*.env`.

---

## Testing

**222 tests**, in layers, each testing what it is best placed to test.

| Layer            | Tests | What it covers                                                                                                                                                                                                        | Needs a DB? |
| ---------------- | ----: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------: |
| `libs/domain`    |    53 | the rules, including both boundaries (exactly 80%, exactly 72 hours), timezone midnight, daylight saving, cycle-safety, determinism                                                                                   |     no      |
| `libs/contracts` |     7 | request normalisation and rejection                                                                                                                                                                                   |     no      |
| API unit         |    47 | config validation, secret merging (round-tripped through a real dotenv parser), error filter, validation pipe, mappers                                                                                                |     no      |
| API integration  |    62 | real HTTP against a real Postgres: auth, **center isolation**, enrol rules and a double-submit race, transfer (including two at once, the center list and `movedFrom`), the public base route, **schema constraints** |     yes     |
| Web              |    53 | whole screens through the real router with a stateful fake API: **the UI after enrolling**, **moving a learner** (confirm, refusal, "moved from" line), empty/loading/error states, sign-out wiping the cache         |     no      |

The integration suite uses its own database (`upskill_test`) and a pinned clock, so it never touches your demo data and every number is exact.

**The tests were checked to bite**, not just to pass: I mutated the rules (80% to 85%, "more than" to "at least", ignoring the timezone, ignoring enrolment date) and the clock, and confirmed each change fails specific tests. Breaking the enrol cache update fails exactly the "updates the screen after enrolling" test.

---

## Design system and UX

- **Tokens, once.** Every colour is a semantic token in [`styles/index.css`](apps/web/src/styles/index.css) (`bg-surface`, `text-warning-ink`), never a raw palette value. The theme follows the system by default; the header toggle switches between light and dark and remembers the choice ([dark-mode screenshot](docs/screenshots/09-dark-mode.png)).
- **Status is never colour alone.** Each state pairs a colour with an icon and a word (`At risk` with a warning triangle), so it reads in greyscale and for colour-blind users.
- **Palette:** slate neutrals, indigo brand, emerald on-track, amber at-risk, rose for errors. **Contrast was measured, not assumed**: every text and background pair in the design tokens is at least 4.8:1 in light mode and 5.8:1 in dark (WCAG AA asks for 4.5). The first pass failed on two pairs (secondary text on the page background and on tinted panels, 4.4 and 4.3), and I darkened that one token.
- **Every section owns its states:** skeleton while loading, a designed empty state, an error with _Try again_. One failing section does not take down the page.
- **Phone:** single column, a bottom tab bar, no horizontal scroll on any page (checked at 390 px). Primary buttons, inputs and tabs are at least 44 px tall; the compact buttons inside lists are 36 px. The picker becomes the page, with a back link.
- **Accessibility:** semantic regions, labelled form fields, visible focus rings, a skip link, `aria-live` for confirmations, sparklines described in words, respects `prefers-reduced-motion`.

---

## How I used Claude

The brief allows Claude and asks what it was used for. I want to be specific.

**I decided:** the stack; the scope; that progress should be normalised all the way down to lesson completions; real JWT auth for coaches rather than a stub; the three add-ons (at-risk queue, path to goal, check-in log) and adding the sparkline; to use the seed JSON as supplied; and how secrets are handled (a single typed `SecretsService`, with a Secrets Manager fetch script for deployed environments).

**Claude (Claude Code) did:** worked through the design with me and proposed options with trade-offs; wrote the domain rules test-first, then the schema, migration, seed, API, web app, tests and this README; ran every suite; and drove the app in a headless browser to check it.

**What was checked by running it, not just writing it:** all 222 tests; moving a learner in the browser (Meera moves Rohan, Karthik sees the same progress, the "moved from" line and an empty check-in log, at desktop and phone width); the mutation checks above; the seed's counts and last-activity timestamps against the source JSON; the center-isolation and transfer story over real HTTP; a production build; and the UI at desktop and phone widths with a check for console errors and horizontal overflow.

Where checking surfaced a real defect, it was fixed rather than waved through (for example: `.env` quoting that corrupted values containing quotes, found by round-tripping through a real parser; and an incremental-build setting that made `nest build` silently drop files).

---

See also: [`docs/API.md`](docs/API.md) for the endpoint reference.

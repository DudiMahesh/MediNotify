# Step 10: Reminders & Scheduling (node-cron)

## Overview
The scheduling engine. Users attach **reminders** to their medicines (time of day +
recurrence). A **node-cron** job scans active reminders every minute, generates
**doses** (`ReminderHistory` rows) when they're due, and advances each reminder to
its next occurrence. Users then act on doses: **taken / skipped / snoozed**.

## Backend

### New dependency
`node-cron` (added to `server/package.json`).

### Files Created
| File | Responsibility |
|------|----------------|
| `utils/schedule.js` | `computeNextRunAt(reminder, from)` — daily/weekly/monthly/custom math (local tz) |
| `repositories/reminder.repository.js` | Reminder CRUD + `findDue(now)` scan query |
| `repositories/reminderHistory.repository.js` | Dose CRUD + range/status queries |
| `services/reminder.service.js` | Reminder logic + nextRunAt (re)compute + audit |
| `services/dose.service.js` | Dose listing + mark/snooze + audit |
| `controllers/reminder.controller.js`, `controllers/dose.controller.js` | HTTP layers |
| `validators/reminder.validators.js` | Zod schemas (incl. WEEKLY/MONTHLY cross-field rules) |
| `routes/v1/reminder.routes.js` | `/reminders` + nested `/reminders/doses` |
| `jobs/reminder.scheduler.js` | the cron task: `runDueReminders`, `startScheduler`, `stopScheduler` |

### Files Modified
- `utils/sanitize.js` — `toPublicReminder` + `toPublicDose` mappers.
- `config/env.js` — `SCHEDULER_ENABLED` (default true) + optional `SCHEDULER_TIMEZONE`.
- `routes/v1/index.js` — mounted `/reminders`.
- `server.js` — `startScheduler()` after listen; `stopScheduler()` on shutdown.

### API Endpoints (auth required, all user-scoped)

**Reminders** — `/api/v1/reminders`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List reminders (optional `?medicineId=&isActive=`) |
| POST | `/` | Create (validates medicine ownership; computes `nextRunAt`) |
| GET | `/:id` | Get one |
| PATCH | `/:id` | Update (recomputes `nextRunAt` when timing/active changes) |
| DELETE | `/:id` | Delete (cascades its dose history) |

**Doses** — `/api/v1/reminders/doses` (declared before `/:id` so "doses" isn't a reminder id)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/doses` | List doses (`?date=YYYY-MM-DD` or `?from=&to=` + `?status=`) |
| PATCH | `/doses/:id` | Mark `{ "status": "TAKEN" \| "SKIPPED" }` |
| PATCH | `/doses/:id/snooze` | Snooze `{ "minutes": 1..1440 }` |

### Recurrence rules (`computeNextRunAt`)
- **DAILY / CUSTOM** — today at `HH:mm`, else tomorrow.
- **WEEKLY** — next selected weekday (`daysOfWeek`, 0=Sun..6=Sat) at `HH:mm`.
- **MONTHLY** — `dayOfMonth` this/next month, clamped to the month's last day (e.g. 31 → Feb 28).
- Always returns the first instant **strictly after** `from`.

### Scheduler behaviour (every minute)
1. `findDue(now)` → active reminders with `nextRunAt <= now`.
2. Create one PENDING dose for the scheduled instant.
3. Advance `nextRunAt` to the next **future** occurrence — **missed slots are skipped, not back-filled** (downtime never floods the user).
4. If the next run passes the medicine's `endDate`, deactivate the reminder (`nextRunAt=null`, `isActive=false`).
- An `isRunning` guard prevents overlapping ticks; each reminder is wrapped in try/catch so one failure can't abort the scan.
- Disable entirely with `SCHEDULER_ENABLED=false`.

> **Notification delivery (email / browser push) is a later step** — this job only owns dose generation + schedule advance.

## Frontend

### Files Created
- `core/models/reminder.model.ts` — Reminder/Dose types, `WEEKDAYS`, `SNOOZE_OPTIONS`.
- `core/services/reminder.service.ts` — reminders CRUD + dose list/mark/snooze.
- `features/reminders/reminders.component.*` — list, active toggle, edit, delete.
- `features/reminders/reminder-form-dialog.component.*` — create/edit (medicine picker, time, frequency, weekday toggles / day-of-month).
- `features/doses/doses.component.*` — "Today's Doses" with Taken / Skip / Snooze.

### Files Modified
- `app.routes.ts` — added `/reminders` and `/doses` (auth-guarded).
- `session-home` — dashboard buttons for Medicines / Reminders / Today's Doses / Profile.
- `core/services/user.service.ts` — **fixed a pre-existing Step 8 bug** (used `tap`, so methods returned the raw envelope instead of `User`; now `tap` for the side-effect + `map` to unwrap). This was breaking `ng build`.

### UI Features
- Recurrence summary chips ("Weekly · Mon, Wed", "Next: Jun 30, 9:00 AM").
- Inline active/inactive slide-toggle with optimistic update + resync on failure.
- Reactive dialog: weekday toggles appear for WEEKLY, day-of-month for MONTHLY.
- Doses page: pending doses float to top; snooze menu (10/15/30/60 min); status chips.

## Setup
No `.env` change required (scheduler defaults to ON, server-local timezone).
Optional, in `server/.env`:
```env
SCHEDULER_ENABLED=true
# SCHEDULER_TIMEZONE=Asia/Kolkata   # blank = server local time
```

```bash
cd server && npm install   # pulls node-cron
cd server && npm run dev    # scheduler logs "⏰ Reminder scheduler started"
cd client && npm start
```

## Testing Instructions

### Quick end-to-end (UI)
1. Login → **Medicines** → add a medicine (if none).
2. **Reminders** → **New reminder** → pick the medicine, set the time to **1–2 minutes from now**, frequency Daily, Active on → Create.
   - ✅ Card shows "Next: …" with that time.
3. Wait for the clock to pass that minute (server log: `⏰ Scheduler generated doses`).
4. **Today's Doses** → the dose appears as **Pending**.
   - **Taken** → chip turns to Taken; **Skip** → Skipped; **Snooze 10 min** → Snoozed until +10.
5. Back on **Reminders**, the card's "Next" has advanced to tomorrow (daily).

### Recurrence checks
- Weekly: pick 2 weekdays → next run lands on the nearest selected day.
- Monthly: day 31 in a 30-day month → fires on the last day.
- Toggle a reminder **off** → `nextRunAt` clears, scheduler ignores it.

### Validation / ownership
- WEEKLY with no weekday → 422; MONTHLY with no day → 422.
- `POST /reminders` with another user's `medicineId` → 400 "Medicine not found for this user".
- `PATCH /reminders/doses/:id` of another user's dose → 404.

### Manual scheduler tick (no waiting)
```bash
cd server
node --env-file=.env --input-type=module -e "
import { runDueReminders } from './src/jobs/reminder.scheduler.js';
runDueReminders(new Date()).then(r => { console.log(r); process.exit(0); });
"
```

### Audit logs
`REMINDER_CREATED/UPDATED/DELETED`, `DOSE_TAKEN/SKIPPED/SNOOZED`.

## Design Notes / Assumptions
- **Timezone**: `timeOfDay` is interpreted in the **server's local timezone** (no per-user tz column yet). A `users.timezone` field can be added later without changing call sites — only `computeNextRunAt`'s reference would shift.
- **Reminders are not soft-deleted** (schema choice): deleting one cascades its dose history. Use the active toggle to pause without losing history.

## Next Step
**Step 11**: Notifications — turn PENDING doses into in-app + email notifications
(`Notification` table, SMTP integration), building directly on the dose rows produced here.

---

## Git Commit Command
```bash
git add .
git commit -m "feat: reminders & node-cron scheduling engine

- Reminder CRUD (user-scoped) with daily/weekly/monthly/custom recurrence
- computeNextRunAt schedule math (local tz, month-end clamping)
- node-cron minute scan generates PENDING doses, advances nextRunAt, skips missed slots
- Dose actions: taken / skipped / snoozed (ReminderHistory) with audit logging
- Frontend: Reminders page + form dialog, Today's Doses page
- Fix pre-existing user.service.ts typing bug that broke ng build (tap -> tap+map)

Step 10 complete"
```

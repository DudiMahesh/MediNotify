# Step 9: Medicine Categories & Medicine CRUD

## Overview
The core domain feature: users manage their own medicines (create, list, search,
filter, edit, soft-delete), each optionally tagged with an admin-managed category.

## Backend

### Files Created
| File | Responsibility |
|------|----------------|
| `repositories/category.repository.js` | Category data access (shared reference table) |
| `repositories/medicine.repository.js` | Medicine data access (user-scoped, soft-delete, paginated) |
| `services/category.service.js` | Category business logic + audit (admin writes) |
| `services/medicine.service.js` | Medicine business logic + audit + category validation |
| `controllers/category.controller.js` | Category HTTP layer |
| `controllers/medicine.controller.js` | Medicine HTTP layer (+ pagination meta) |
| `validators/category.validators.js` | Zod schemas |
| `validators/medicine.validators.js` | Zod schemas (incl. list query + date rules) |
| `routes/v1/category.routes.js` | `/categories` routes (read: any user, write: ADMIN) |
| `routes/v1/medicine.routes.js` | `/medicines` routes (user-scoped) |

### Files Modified
- `utils/sanitize.js` — added `toPublicCategory` + `toPublicMedicine` mappers.
- `routes/v1/index.js` — mounted `/categories` and `/medicines`.

### API Endpoints

**Categories** (`/api/v1/categories`) — auth required
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | any user | List all categories |
| POST | `/` | ADMIN | Create category |
| PATCH | `/:id` | ADMIN | Update category |
| DELETE | `/:id` | ADMIN | Delete category (medicines keep, lose tag) |

**Medicines** (`/api/v1/medicines`) — auth required, always scoped to the caller
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Paginated list. Query: `page, limit, search, categoryId, frequency, sort, order` |
| POST | `/` | Create a medicine |
| GET | `/:id` | Get one medicine |
| PATCH | `/:id` | Update a medicine |
| DELETE | `/:id` | Soft-delete a medicine |

### Key Features
- **Ownership isolation** — every medicine query is filtered by `userId`; users can never see or touch another user's data (404 on cross-user access).
- **Soft delete** — `deletedAt` preserves rows for future adherence history; listings exclude them.
- **Pagination** — single `$transaction` returns the page + total count; response carries `meta { page, limit, total, totalPages }`.
- **Search & filter** — case-insensitive name search, filter by category/frequency, sortable.
- **Category integrity** — a provided `categoryId` is validated to exist before save (400 otherwise).
- **RBAC** — category mutations gated by `authorize(ROLES.ADMIN)`.
- **Validation** — Zod everywhere; `endDate` must be ≥ `startDate`; enums mirror Prisma.
- **Audit logging** — `MEDICINE_CREATED/UPDATED/DELETED`, `CATEGORY_CREATED/UPDATED/DELETED`.

## Frontend

### Files Created
- `core/models/medicine.model.ts` — Medicine/Category types + enum option lists.
- `core/services/category.service.ts` — category list client.
- `core/services/medicine.service.ts` — medicine CRUD client (typed, query params).
- `features/medicines/medicines.component.ts|html|css` — "My Medicines" page (card grid, search, filters, pagination, menu actions).
- `features/medicines/medicine-form-dialog.component.ts|html` — add/edit dialog (reactive form).

### Files Modified
- `app.routes.ts` — added lazy `/medicines` route (auth-guarded).
- `features/session-home/...html` — added a **My Medicines** button.

### UI Features
- Responsive card grid with frequency / food-timing / category chips.
- Debounced (350 ms) name search; category & frequency dropdown filters.
- Material paginator; auto-steps back a page when the last item on a page is deleted.
- Add/Edit dialog with validation, category picker, date pickers.
- Empty state (distinguishes "no medicines yet" vs "no results for filters").
- Snackbar feedback + confirm dialog on delete.

## Setup
No new dependencies. Categories are already seeded (8 of them from Step 6).

```bash
cd server && npm run dev      # backend
cd client && npm start        # frontend
```

## Testing Instructions

### Backend (or via UI)
1. Login as a normal user.
2. **List categories** — `GET /api/v1/categories` → 8 seeded categories.
3. **Create medicine** — from the UI "Add medicine", or:
   ```
   POST /api/v1/medicines
   { "name":"Paracetamol", "dosage":"500mg", "frequency":"DAILY",
     "foodTiming":"AFTER_FOOD", "startDate":"2026-06-29" }
   ```
   ✅ 201 with the created medicine (category null).
4. **List/search** — `GET /api/v1/medicines?search=para&page=1&limit=10` → paginated, with `meta`.
5. **Update** — `PATCH /api/v1/medicines/:id { "dosage":"650mg" }` ✅.
6. **Delete** — `DELETE /api/v1/medicines/:id` ✅; it disappears from the list (soft-deleted).
7. **Ownership** — log in as a different user, try `GET /medicines/:id` of the first user → **404**.
8. **Admin category** — as `admin@medinotify.ai`, `POST /categories { "name":"Vitamins" }` ✅; as a normal user → **403**.
9. **Validation** — `endDate` before `startDate` → 422; unknown `categoryId` → 400.

### Frontend
1. Dashboard → **My Medicines**.
2. Add a medicine via the dialog → appears as a card.
3. Search / filter by category / frequency → list updates (search is debounced).
4. Edit via the ⋮ menu → changes reflected.
5. Delete via the ⋮ menu → confirm → removed.
6. Paginate when you have > 10 medicines.

### Verify audit logs
```sql
SELECT action, "entityId", "createdAt" FROM audit_logs ORDER BY "createdAt" DESC LIMIT 10;
```
Expect `MEDICINE_CREATED`, `MEDICINE_UPDATED`, `MEDICINE_DELETED`, `CATEGORY_CREATED`, etc.

## Known Pre-existing Issue (Step 8, not introduced here)
`client/src/app/core/services/user.service.ts` types several methods as
`Observable<User>` while returning `Observable<ApiResponse<...>>` (uses `tap`, not
`map`). `tsc --noEmit` flags it. Not touched in this step — flag for a quick
follow-up (swap `tap` → `map((res) => res.data.user)` and keep the side-effect).

## Next Step
**Step 10**: Reminders & Scheduling (node-cron) — schedule doses per medicine, the
cron scan over `reminders.nextRunAt`, and `reminder_history` dose tracking.

---

## Git Commit Command
```bash
git add .
git commit -m "feat: medicine & category modules (CRUD, search, pagination, RBAC)

- Backend: user-scoped medicine CRUD with soft-delete, pagination, search/filter
- Categories: list for all users, admin-only create/update/delete
- Zod validation (date rules, enums), category-existence checks, audit logging
- Frontend: My Medicines page (card grid, debounced search, filters, paginator)
- Add/Edit dialog with reactive form + category picker

Step 9 complete"
```

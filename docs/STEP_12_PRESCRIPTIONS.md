# Step 12: Prescriptions (Image Uploads)

## Overview
Users upload **prescription scans** (images) and keep them with optional
title/notes. Files are stored on **Cloudinary** (never on local disk), and each
prescription can be linked from medicines (`Medicine.prescriptionId`, already in
the schema). Prescriptions are **soft-deleted** so linked medicines and history
survive; the Cloudinary asset is removed best-effort.

Reuses the Step 8 upload stack (multer in-memory + Cloudinary integration).

## Backend

### Files Created
| File | Responsibility |
|------|----------------|
| `repositories/prescription.repository.js` | User-scoped CRUD + paginated list + soft-delete (`_count.medicines`) |
| `services/prescription.service.js` | Upload/replace image, title/notes, soft-delete + asset cleanup, audit |
| `controllers/prescription.controller.js` | HTTP layer (multipart aware) |
| `validators/prescription.validators.js` | Zod schemas (title/notes/list query/id) |
| `routes/v1/prescription.routes.js` | `/prescriptions` routes |

### Files Modified
- `integrations/storage/cloudinary.js` — `uploadBuffer` now accepts a
  `transformation` option (prescriptions use a 1600px limit + `quality:auto`
  instead of the 512px avatar square).
- `middleware/upload.js` — added `uploadSingleOptional(field)` for updates where
  the image is optional.
- `utils/sanitize.js` — added `toPublicPrescription` (exposes `imageUrl`,
  `medicineCount`; hides the Cloudinary `publicId`).
- `routes/v1/index.js` — mounted `/prescriptions`.

### API Endpoints (auth required, all user-scoped) — `/api/v1/prescriptions`
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/` | — | List (`?page=&limit=&search=`), paginated |
| POST | `/` | `multipart`: `image` (req) + `title?`, `notes?` | Upload a prescription |
| GET | `/:id` | — | Get one |
| PATCH | `/:id` | `multipart`: `image?`, `title?`, `notes?` | Update meta, optionally replace image |
| DELETE | `/:id` | — | Soft-delete + remove Cloudinary asset |

> Multer runs **before** `validate` so the multipart text fields populate
> `req.body` before Zod parses them. Images: JPG/PNG/WebP/GIF, 5 MB max.

## Frontend

### Files Created
| File | Responsibility |
|------|----------------|
| `core/models/prescription.model.ts` | `Prescription`, `PrescriptionMeta` types |
| `core/services/prescription.service.ts` | API calls (FormData), list/create/update/remove |
| `features/prescriptions/prescriptions.component.{ts,html,css}` | Upload form + responsive grid |

### Files Modified
- `app.routes.ts` — added lazy `/prescriptions` route (auth-guarded).
- `features/session-home/...` — added a **Prescriptions** quick-action button.

### Page behaviour
- Upload form: pick an image (client-side type + 5 MB checks, instant preview via
  `URL.createObjectURL`), optional title/notes, then upload.
- Grid of cards: thumbnail (click → open full image in a new tab), title, notes
  (2-line clamp), date, linked-medicine count, and delete.
- Paginated (12/page); friendly empty state.

## Testing

### Prerequisite
Cloudinary must be configured in `server/.env` (`CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Without it, uploads return a clear
`503 File uploads are not configured` (listing/delete still work).

### Backend (curl / Postman)
1. `cd server && npm run dev`; log in to get an access token.
2. Upload: `POST /api/v1/prescriptions` as `multipart/form-data` with `image`
   (a file) and optional `title`/`notes` → `201` with the new prescription.
3. `GET /api/v1/prescriptions` → your prescription with `imageUrl` + `medicineCount`.
4. `DELETE /api/v1/prescriptions/:id` → soft-deleted; it disappears from the list.

### Frontend
1. `cd client && npm start`, sign in → open **Prescriptions** (dashboard button).
2. Choose an image (see the preview), add a title, **Upload** → it appears in the grid.
3. Click a thumbnail to open the full image; delete one and confirm it's removed.

### Build verification
- `cd client && npx ng build` → succeeds (only the pre-existing bundle-budget warning).
- Backend import graph verified via `createApp()` smoke check.

## Notes & Design Decisions
- **No new migration** — `Prescription` table already existed (Step 5).
- **Soft delete** keeps the row; linked medicines `SetNull` their `prescriptionId`
  (defined in the schema), so deleting a prescription never orphans a medicine.
- Linking a prescription **from** the medicine form (selecting an existing
  prescription) is deferred — the relation exists and `medicineCount` already
  surfaces it; the picker can be added when the medicine form is revisited.

## Suggested commit
```bash
git add server/src/repositories/prescription.repository.js \
  server/src/services/prescription.service.js server/src/controllers/prescription.controller.js \
  server/src/validators/prescription.validators.js server/src/routes/v1/prescription.routes.js \
  server/src/routes/v1/index.js server/src/middleware/upload.js \
  server/src/integrations/storage/cloudinary.js server/src/utils/sanitize.js \
  client/src/app/core/models/prescription.model.ts \
  client/src/app/core/services/prescription.service.ts \
  client/src/app/features/prescriptions client/src/app/features/session-home \
  client/src/app/app.routes.ts docs/STEP_12_PRESCRIPTIONS.md
git commit -m "feat(step-12): prescriptions module (Cloudinary image upload, in-app gallery)"
```

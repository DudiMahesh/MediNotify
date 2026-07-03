# Step 8: User Module (Profile & Image Upload)

## Overview
Complete user profile management with image upload to Cloudinary, password change, and account deletion.

## Backend Implementation

### Files Modified/Created
- `server/src/controllers/user.controller.js` - Profile HTTP handlers
- `server/src/services/user.service.js` - Profile business logic
- `server/src/repositories/user.repository.js` - User data access
- `server/src/routes/v1/user.routes.js` - Profile routes
- `server/src/validators/user.validators.js` - Zod schemas for profile/password
- `server/src/middleware/upload.js` - Multer in-memory file upload
- `server/src/integrations/storage/cloudinary.js` - Cloudinary integration

### API Endpoints
All operate on authenticated user's own account (`/api/v1/users/me`):

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/me` | Get current user profile |
| PATCH | `/me` | Update profile (fullName, phone) |
| PATCH | `/me/password` | Change password |
| POST | `/me/avatar` | Upload profile image |
| DELETE | `/me/avatar` | Remove profile image |
| DELETE | `/me` | Soft-delete account |

### Key Features
- **Image Upload**: Multer (in-memory) + Cloudinary
- **Validation**: Zod schemas for all inputs
- **Security**: 
  - MIME type validation (JPEG/PNG/WEBP/GIF only)
  - 5 MB file size limit
  - Auto-resize to 512x512 on Cloudinary
  - Old image cleanup on new upload
- **Audit Logging**: All profile changes logged to AuditLog table
- **Soft Delete**: Account deletion is reversible (sets `deletedAt`)

## Frontend Implementation

### Files Created
- `client/src/app/core/services/user.service.ts` - User API client
- `client/src/app/features/profile/profile.component.ts` - Profile page
- `client/src/app/features/profile/profile.component.html` - Template
- `client/src/app/features/profile/profile.component.css` - Styles

### Files Modified
- `client/src/app/app.routes.ts` - Added `/profile` route
- `client/src/app/features/session-home/` - Added "My Profile" button

### UI Features
- **Profile Section**: 
  - Avatar display with upload/remove actions
  - Edit full name and phone
  - Read-only email and role display
- **Password Section**: Change password with validation
- **Danger Zone**: Account deletion with confirmation
- **Responsive**: Mobile-friendly layout
- **Real-time Updates**: Profile changes update session state immediately

## Setup Instructions

### 1. Configure Cloudinary (Required for Image Upload)

1. Create free account at https://cloudinary.com
2. Get credentials from Dashboard:
   - Cloud Name
   - API Key
   - API Secret

3. Add to `server/.env`:
```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**Note**: Image upload will return 503 error if Cloudinary is not configured. Other profile features work without it.

### 2. Install Dependencies (if not already installed)

Backend:
```bash
cd server
npm install multer cloudinary
```

### 3. Start Development Servers

Backend:
```bash
cd server
npm run dev
```

Frontend:
```bash
cd client
npm start
```

## Testing Instructions

### 1. Profile Management
1. Login at http://localhost:4200/auth/login
2. Click "My Profile" button from dashboard
3. **Test Profile Update**:
   - Edit full name (e.g., "John Doe")
   - Add/edit phone number (e.g., "+1 234 567 8900")
   - Click "Update Profile"
   - ✅ Should see success message and changes reflected immediately

### 2. Avatar Upload
1. On profile page, click "Upload Image"
2. Select an image (JPEG/PNG/WEBP/GIF, max 5MB)
3. ✅ Avatar should appear after upload
4. Click "Remove" button
5. ✅ Avatar should disappear, showing placeholder icon

**Test Error Cases**:
- Upload unsupported file type → Error message
- Upload file > 5MB → Error message
- Upload without Cloudinary configured → 503 error (expected if not set up)

### 3. Password Change
1. Navigate to "Change Password" section
2. Enter:
   - Current password
   - New password (min 8 chars, uppercase, lowercase, number)
   - Confirm password (must match)
3. Click "Change Password"
4. ✅ Success message shown, form cleared
5. Logout and login with new password to verify

**Test Validations**:
- Wrong current password → "Current password is incorrect"
- Password too short → Validation error
- Missing uppercase/lowercase/number → Pattern validation
- Passwords don't match → "Passwords do not match"
- Same as current password → "New password must be different"

### 4. Account Deletion
1. Scroll to "Danger Zone"
2. Click "Delete My Account"
3. Confirm in browser dialog
4. ✅ Redirected to login page
5. Try to login with deleted account → Should fail (soft-deleted)

### 5. Verify Backend Audit Logs
Check database `AuditLog` table for entries:
```sql
SELECT * FROM "AuditLog" ORDER BY "createdAt" DESC LIMIT 10;
```

Should see actions:
- `PROFILE_UPDATED`
- `AVATAR_UPDATED` / `AVATAR_REMOVED`
- `PASSWORD_CHANGED`
- `ACCOUNT_DELETED`

## Best Practices Implemented

### Backend
✅ **Clean Architecture**: Controllers → Services → Repositories  
✅ **Input Validation**: Zod schemas prevent invalid data  
✅ **Error Handling**: Consistent AppError + global handler  
✅ **Security**: File type/size validation, httpOnly cookies  
✅ **Audit Trail**: All mutations logged with actor + timestamp  
✅ **Graceful Degradation**: Upload returns 503 if Cloudinary unconfigured  
✅ **Resource Cleanup**: Old Cloudinary images deleted automatically  

### Frontend
✅ **Reactive State**: Angular Signals for real-time UI updates  
✅ **Type Safety**: TypeScript interfaces for all API models  
✅ **User Feedback**: Material snackbars for success/error  
✅ **Form Validation**: Template-driven + reactive validators  
✅ **Responsive Design**: Mobile-first with Tailwind utilities  
✅ **Loading States**: Disabled buttons during async operations  
✅ **Confirmation Dialogs**: Destructive actions require confirmation  

## Common Issues & Solutions

### Issue: "File uploads are not configured on the server"
**Cause**: Cloudinary credentials missing from `.env`  
**Solution**: Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` to `server/.env`

### Issue: CORS error on file upload
**Cause**: `CLIENT_URL` doesn't match frontend origin  
**Solution**: Verify `CLIENT_URL=http://localhost:4200` in `server/.env`

### Issue: Profile changes don't reflect in header/navbar
**Cause**: Not using `AuthService.updateCurrentUser()`  
**Solution**: UserService already calls it after every mutation (✅ fixed)

### Issue: Image upload slow
**Expected**: Cloudinary upload + auto-resize takes 2-5 seconds  
**Optimization**: Consider lazy-loading images, showing upload progress

## File Structure
```
server/src/
├── controllers/user.controller.js          # HTTP layer
├── services/user.service.js                # Business logic
├── repositories/user.repository.js         # Data access
├── routes/v1/user.routes.js                # Route definitions
├── validators/user.validators.js           # Zod schemas
├── middleware/upload.js                    # Multer config
└── integrations/storage/cloudinary.js      # Cloudinary SDK wrapper

client/src/app/
├── core/services/user.service.ts           # User API client
└── features/profile/
    ├── profile.component.ts                # Component logic
    ├── profile.component.html              # Template
    └── profile.component.css               # Styles
```

## Next Step
**Step 9**: Medicine Categories & Medicine CRUD (will use the image upload system for medicine photos)

---

## Git Commit Command
```bash
git add .
git commit -m "feat: implement user profile module with Cloudinary uploads

- Backend: profile CRUD, image upload/delete, password change, soft-delete
- Frontend: profile page with avatar upload, form validation
- Cloudinary integration with auto-resize and cleanup
- Audit logging for all profile mutations
- Responsive UI with Material Design

Step 8 complete"
```

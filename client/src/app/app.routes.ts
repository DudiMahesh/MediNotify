import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

/**
 * Root routing table.
 *
 * - /auth/*      → lazy auth feature (login, register, forgot/reset)
 * - /dashboard   → authenticated users (full UI in Step 13)
 * - /admin       → ADMIN only (full UI in Step 14)
 *
 * The temporary SessionHomeComponent backs both protected routes for now so
 * the auth flow has real destinations to land on.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: 'dashboard',
        title: 'Dashboard · MediNotify AI',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'profile',
        title: 'Profile · MediNotify AI',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'medicines',
        title: 'My Medicines · MediNotify AI',
        loadComponent: () =>
          import('./features/medicines/medicines.component').then((m) => m.MedicinesComponent),
      },
      {
        path: 'reminders',
        title: 'My Reminders · MediNotify AI',
        loadComponent: () =>
          import('./features/reminders/reminders.component').then((m) => m.RemindersComponent),
      },
      {
        path: 'doses',
        title: "Today's Doses · MediNotify AI",
        loadComponent: () =>
          import('./features/doses/doses.component').then((m) => m.DosesComponent),
      },
      {
        path: 'prescriptions',
        title: 'My Prescriptions · MediNotify AI',
        loadComponent: () =>
          import('./features/prescriptions/prescriptions.component').then(
            (m) => m.PrescriptionsComponent
          ),
      },
      {
        path: 'notifications',
        title: 'Notifications · MediNotify AI',
        loadComponent: () =>
          import('./features/notifications/notifications.component').then(
            (m) => m.NotificationsComponent
          ),
      },

      {
        path: 'admin',
        canActivate: [roleGuard('ADMIN')],
        title: 'Admin · MediNotify AI',
        loadComponent: () =>
          import('./features/admin-dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
      },
    ]
  },

  { path: '**', redirectTo: 'dashboard' },
];

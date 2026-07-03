/**
 * Production environment configuration.
 *
 * This is the DEFAULT environment (the build's default configuration is
 * `production`). During `ng serve` / development builds, the Angular CLI
 * replaces this file with `environment.development.ts` (see angular.json
 * `fileReplacements`).
 *
 * Update `apiUrl` to your deployed Render backend URL before deploying.
 */



export const environment = {
  production: true,
  appName: 'MediNotify AI',
  /** Backend REST API base URL (set to your Render URL at deploy time). */
  apiUrl: 'https://medinotify-rxdd.onrender.com/api/v1',   // ← Deployed Render backend
};

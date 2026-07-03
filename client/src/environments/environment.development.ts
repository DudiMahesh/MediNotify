/**
 * Development environment configuration.
 *
 * `apiUrl` is a RELATIVE path because `ng serve` proxies every `/api` request
 * to the Express backend on http://localhost:5000 (see proxy.conf.json).
 * This avoids CORS issues during local development.
 */
export const environment = {
  production: false,
  appName: 'MediNotify AI',
  apiUrl: '/api/v1',
};

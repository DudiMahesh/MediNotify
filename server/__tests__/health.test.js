import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Health Routes', () => {
  const app = createApp();
  it('GET /api/v1/health should return status ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });
});

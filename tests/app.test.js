const request = require('supertest');
const app = require('../src/app');

describe('TaskFlow app', () => {
  test('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.app).toBe('TaskFlow');
  });

  test('GET / serves the frontend', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('TaskFlow');
  });

  test('unknown API route returns 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.statusCode).toBe(404);
  });

  test('PATCH with invalid id returns 400', async () => {
    const res = await request(app).patch('/api/tasks/123').send({ completed: true });
    expect(res.statusCode).toBe(400);
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../server/index.js';

describe('QuietSolve API', () => {
  const app = createApp();

  it('GET /api/health returns server capability and demos', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.hydrogenModel).toBe('gemini-4-hydrogen');
    expect(Array.isArray(res.body.demos)).toBe(true);
    expect(res.body.demos.length).toBe(3);
  });

  it('POST /api/wolfram returns structured demo steps for calculus-integral', async () => {
    const res = await request(app)
      .post('/api/wolfram')
      .send({ demoId: 'calculus-integral' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stepByStepAvailable).toBe(true);
    expect(res.body.steps.length).toBe(5);
    expect(res.body.finalAnswerLatex).toContain('e^x');
  });

  it('POST /api/wolfram rejects empty query with 400', async () => {
    const res = await request(app).post('/api/wolfram').send({ query: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('POST /api/explain-step streams Hydrogen SSE explanation for a touched step', async () => {
    const wolframRes = await request(app)
      .post('/api/wolfram')
      .send({ demoId: 'calculus-integral' });

    const targetStep = wolframRes.body.steps[0];
    const explainRes = await request(app)
      .post('/api/explain-step')
      .send({
        problemText: '다음 부정적분을 구하시오: ∫ x e^x dx',
        problemLatex: '\\int x e^x \\, dx',
        wolframQuery: wolframRes.body.query,
        finalAnswer: wolframRes.body.finalAnswer,
        steps: wolframRes.body.steps,
        targetStep,
        demoId: 'calculus-integral',
        thinkingLevel: 'HIGH',
      });

    expect(explainRes.status).toBe(200);
    expect(explainRes.headers['content-type']).toContain('text/event-stream');
    expect(explainRes.text).toContain('"type":"delta"');
    expect(explainRes.text).toContain('"type":"done"');
    expect(explainRes.text).toContain('LIATE');
  });
});

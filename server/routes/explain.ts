import { Router } from 'express';
import { streamStepExplanation } from '../services/hydrogen.js';
import type { ExplainStepRequest } from '../types.js';

export const explainRouter = Router();

explainRouter.post('/', async (req, res) => {
  const body = req.body as Partial<ExplainStepRequest>;
  if (!body?.targetStep || !body?.wolframQuery) {
    res.status(400).json({ error: '해설할 단계 정보가 누락되었습니다.' });
    return;
  }

  const headerKey = req.header('x-gemini-api-key')?.trim();
  const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (res.writableEnded) return;
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const explainPayload: ExplainStepRequest = {
      problemText: body.problemText || body.wolframQuery,
      problemLatex: body.problemLatex,
      wolframQuery: body.wolframQuery,
      finalAnswer: body.finalAnswer,
      steps: body.steps || [body.targetStep],
      targetStep: body.targetStep,
      followUpQuestion: body.followUpQuestion,
      history: body.history,
      thinkingLevel: body.thinkingLevel || 'HIGH',
      demoId: body.demoId,
    };

    const { usedDemo } = await streamStepExplanation(
      explainPayload,
      apiKey,
      (chunk) => sendEvent({ type: 'delta', text: chunk }),
      abortController.signal,
    );

    sendEvent({ type: 'done', usedDemo });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Hydrogen 세부 해설 생성 중 오류가 발생했습니다.';
    sendEvent({ type: 'error', error: message });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

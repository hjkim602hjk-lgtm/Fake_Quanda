import { Router } from 'express';
import { DEMO_PROBLEMS } from '../data/demoProblems.js';
import { recognizeProblemFromImage } from '../services/hydrogen.js';
import type { RecognizeRequest } from '../types.js';

export const recognizeRouter = Router();

recognizeRouter.post('/', async (req, res) => {
  try {
    const body = req.body as Partial<RecognizeRequest>;
    if (!body?.imageBase64) {
      res.status(400).json({ error: '이미지 데이터가 전달되지 않았습니다.' });
      return;
    }

    const headerKey = req.header('x-gemini-api-key')?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      res.status(400).json({
        error:
          'GEMINI_API_KEY가 설정되어 있지 않습니다. 설정에서 API 키를 입력하거나 데모 문제를 이용해 주세요.',
        code: 'MISSING_GEMINI_KEY',
        availableDemos: DEMO_PROBLEMS.map((d) => ({
          id: d.id,
          label: d.label,
          shortFormula: d.shortFormula,
        })),
      });
      return;
    }

    const result = await recognizeProblemFromImage(
      body.imageBase64,
      body.mimeType || 'image/jpeg',
      apiKey,
    );
    res.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : '이미지 문제 인식 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

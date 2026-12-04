import { Router } from 'express';
import { DEMO_PROBLEMS, getDemoProblemById } from '../data/demoProblems.js';
import { queryWolframAlpha } from '../services/wolfram.js';
import type { WolframQueryRequest } from '../types.js';

export const wolframRouter = Router();

wolframRouter.post('/', async (req, res) => {
  try {
    const body = req.body as Partial<WolframQueryRequest>;

    if (body?.demoId) {
      const demo = getDemoProblemById(body.demoId);
      if (!demo) {
        res.status(404).json({ error: '요청한 데모 문제를 찾을 수 없습니다.' });
        return;
      }
      res.json(demo.wolfram);
      return;
    }

    const query = body?.query?.trim() || '';
    if (!query) {
      res.status(400).json({ error: 'Wolfram Alpha에 보낼 수식 쿼리를 입력해 주세요.' });
      return;
    }

    const headerAppId = req.header('x-wolfram-app-id')?.trim();
    const appId = headerAppId || process.env.WOLFRAM_APP_ID?.trim();

    if (!appId) {
      // Check if query matches one of our built-in demo problems closely
      const matchedDemo = DEMO_PROBLEMS.find(
        (d) => d.wolfram.query.toLowerCase() === query.toLowerCase(),
      );
      if (matchedDemo) {
        res.json(matchedDemo.wolfram);
        return;
      }

      res.status(400).json({
        error:
          'WOLFRAM_APP_ID가 설정되어 있지 않습니다. 설정에서 Wolfram AppID를 입력하거나 데모 문제를 체험해 보세요.',
        code: 'MISSING_WOLFRAM_APP_ID',
      });
      return;
    }

    const result = await queryWolframAlpha(query, appId);
    res.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Wolfram Alpha API 조회 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

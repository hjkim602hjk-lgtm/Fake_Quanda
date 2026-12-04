import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { DEMO_PROBLEMS } from './data/demoProblems.js';
import { explainRouter } from './routes/explain.js';
import { recognizeRouter } from './routes/recognize.js';
import { wolframRouter } from './routes/wolfram.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasWolframKey: Boolean(process.env.WOLFRAM_APP_ID?.trim()),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      hydrogenModel: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
      demos: DEMO_PROBLEMS.map((d) => ({
        id: d.id,
        label: d.label,
        shortFormula: d.shortFormula,
        subject: d.subject,
        recognition: d.recognition,
      })),
    });
  });

  app.use('/api/recognize', recognizeRouter);
  app.use('/api/wolfram', wolframRouter);
  app.use('/api/explain-step', explainRouter);

  const distDir = path.resolve(__dirname, '../dist');
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  return app;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase();

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`QuietSolve API server listening on http://127.0.0.1:${port}`);
  });
}

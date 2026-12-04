import type {
  ApiSettings,
  ChatTurn,
  HealthStatus,
  RecognizeResponse,
  SolutionStep,
  ThinkingLevelOption,
  WolframSolveResult,
} from '../types/solver.ts';

function buildHeaders(settings?: ApiSettings): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (settings?.geminiApiKey.trim()) {
    headers['x-gemini-api-key'] = settings.geminiApiKey.trim();
  }
  if (settings?.wolframAppId.trim()) {
    headers['x-wolfram-app-id'] = settings.wolframAppId.trim();
  }
  return headers;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('서버 상태를 확인하지 못했습니다.');
  }
  return (await res.json()) as HealthStatus;
}

export async function recognizeProblem(
  imageBase64: string,
  mimeType: string,
  settings: ApiSettings,
): Promise<RecognizeResponse> {
  const res = await fetch('/api/recognize', {
    method: 'POST',
    headers: buildHeaders(settings),
    body: JSON.stringify({ imageBase64, mimeType }),
  });
  const data = (await res.json()) as RecognizeResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || '문제 이미지 인식에 실패했습니다.');
  }
  return data;
}

export async function solveWithWolfram(
  payload: { query: string; demoId?: string },
  settings: ApiSettings,
): Promise<WolframSolveResult> {
  const res = await fetch('/api/wolfram', {
    method: 'POST',
    headers: buildHeaders(settings),
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as WolframSolveResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Wolfram Alpha 풀이에 실패했습니다.');
  }
  return data;
}

export interface ExplainStepParams {
  problemText: string;
  problemLatex?: string;
  wolframQuery: string;
  finalAnswer?: string;
  steps: SolutionStep[];
  targetStep: SolutionStep;
  followUpQuestion?: string;
  history?: ChatTurn[];
  thinkingLevel: ThinkingLevelOption;
  demoId?: string;
}

export async function streamExplainStep(
  params: ExplainStepParams,
  settings: ApiSettings,
  handlers: {
    onDelta: (chunk: string) => void;
    onDone: (meta: { usedDemo?: boolean }) => void;
    onError: (message: string) => void;
  },
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch('/api/explain-step', {
    method: 'POST',
    headers: buildHeaders(settings),
    body: JSON.stringify(params),
    signal,
  });

  if (!res.ok || !res.body) {
    const errBody = await res.json().catch(() => ({ error: 'Hydrogen 해설 요청에 실패했습니다.' }));
    throw new Error((errBody as { error?: string }).error || 'Hydrogen 해설 요청 실패');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;

      try {
        const evt = JSON.parse(jsonStr) as {
          type: 'delta' | 'done' | 'error';
          text?: string;
          usedDemo?: boolean;
          error?: string;
        };
        if (evt.type === 'delta' && evt.text) {
          handlers.onDelta(evt.text);
        } else if (evt.type === 'done') {
          handlers.onDone({ usedDemo: evt.usedDemo });
        } else if (evt.type === 'error') {
          handlers.onError(evt.error || 'Hydrogen 스트림 오류');
        }
      } catch {
        // ignore incomplete/malformed SSE lines
      }
    }
  }
}

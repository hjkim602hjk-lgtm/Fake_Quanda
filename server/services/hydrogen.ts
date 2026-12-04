import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  ExplainStepRequest,
  RecognizeResponse,
  ThinkingLevelOption,
} from '../types.js';
import { getDemoProblemById } from '../data/demoProblems.js';

const DEFAULT_HYDROGEN_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

function mapThinkingLevel(level?: ThinkingLevelOption): ThinkingLevel {
  switch (level) {
    case 'LOW':
      return ThinkingLevel.LOW;
    case 'MEDIUM':
      return ThinkingLevel.MEDIUM;
    case 'HIGH':
    default:
      return ThinkingLevel.HIGH;
  }
}

function stripDataUrlPrefix(base64OrDataUrl: string): {
  data: string;
  detectedMime?: string;
} {
  const match = base64OrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { detectedMime: match[1], data: match[2] };
  }
  return { data: base64OrDataUrl };
}

export async function recognizeProblemFromImage(
  imageBase64: string,
  mimeType: string,
  apiKey: string,
): Promise<RecognizeResponse> {
  const ai = new GoogleGenAI({ apiKey });
  const { data, detectedMime } = stripDataUrlPrefix(imageBase64);
  const resolvedMime = mimeType || detectedMime || 'image/jpeg';

  const prompt = `당신은 수학·물리·화학 문제 이미지 인식 전문가입니다.
첨부된 사진에서 핵심 문제 1개를 정확히 읽고 다음 JSON 스키마로만 응답하세요.

{
  "problemText": "사용자에게 보여줄 한국어/수식 문제 원문 요약",
  "problemLatex": "KaTeX 렌더링 가능한 핵심 수식 LaTeX (예: \\int x e^x \\, dx 또는 2x^2 - 5x - 3 = 0)",
  "wolframQuery": "Wolfram Alpha Full Results API v2에 바로 입력할 영문/수식 쿼리 (예: integrate x * e^x dx, solve 2x^2 - 5x - 3 = 0, local extrema 2x^3 - 9x^2 + 12x - 5)",
  "subject": "과목 및 단원 (예: 미적분학 · 부정적분)",
  "note": "풀이 방향 한 줄 요약 (한국어)"
}

규칙:
- wolframQuery는 반드시 Wolfram Alpha가 즉시 계산할 수 있는 간결한 영문 수학/과학 쿼리여야 합니다.
- 사진이 흐리거나 여러 문제가 보이면 가장 중앙의 큰 문제를 선택하세요.
- JSON 외의 마크다운 코드블록이나 부가 설명을 출력하지 마세요.`;

  const response = await ai.models.generateContent({
    model: DEFAULT_HYDROGEN_MODEL,
    contents: [
      {
        inlineData: {
          mimeType: resolvedMime,
          data,
        },
      },
      { text: prompt },
    ],
    config: {
      responseMimeType: 'application/json',
      temperature: 0.1,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
    },
  });

  const rawText = response.text?.trim() || '';
  if (!rawText) {
    throw new Error('Hydrogen이 이미지에서 문제를 인식하지 못했습니다.');
  }

  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<RecognizeResponse>;
    if (!parsed.wolframQuery) {
      throw new Error('wolframQuery 누락');
    }
    return {
      problemText: parsed.problemText || parsed.wolframQuery,
      problemLatex: parsed.problemLatex || parsed.wolframQuery,
      wolframQuery: parsed.wolframQuery,
      subject: parsed.subject || '수학 · 과학',
      note: parsed.note,
    };
  } catch {
    return {
      problemText: rawText,
      problemLatex: rawText,
      wolframQuery: rawText,
      subject: '수학 · 과학',
      note: '인식 결과를 확인하고 필요 시 쿼리를 다듬어 주세요.',
    };
  }
}

function buildStepExplainPrompt(req: ExplainStepRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `당신은 조용한 도서관에서 학생 옆에 앉아 차분하고 명쾌하게 설명해 주는 AI 수학·과학 튜터 **Hydrogen**입니다.
사용자는 Wolfram Alpha의 단계별 해설 중 특정 단계를 터치해 세부 설명을 요청했습니다.

작성 규칙:
1. 반드시 한국어로 설명하고, 모든 수식은 KaTeX 호환 LaTeX($...$ 인라인, $$...$$ 블록)으로 작성하세요.
2. 불필요한 감탄사나 과장 없이 명료하고 구조화된 마크다운 소제목(###)을 사용하세요.
3. 기본적으로 다음 구조를 따르세요 (후속 질문일 때는 질문에 직접 답하세요):
   - ### 이 단계의 핵심
   - ### 사용된 공식 · 개념
   - ### 생략된 중간 전개
   - ### 도서관 체크포인트 (실수 주의)
4. Wolfram Alpha가 생략한 암산·이항·통분·치환 과정을 빠짐없이 연결해 주세요.`;

  const stepsContext = req.steps
    .map((s) => {
      const marker = s.id === req.targetStep.id ? '👉 [사용자가 터치한 단계] ' : '';
      return `${marker}Step ${s.stepNumber} (${s.title}): ${s.rawPlaintext}`;
    })
    .join('\n');

  const historyText = (req.history ?? [])
    .map((turn) => `${turn.role === 'user' ? '학생' : 'Hydrogen'}: ${turn.text}`)
    .join('\n\n');

  const userPrompt = `[원본 문제]
${req.problemText}
${req.problemLatex ? `수식: $${req.problemLatex}$` : ''}
Wolfram 쿼리: ${req.wolframQuery}
${req.finalAnswer ? `최종 정답: ${req.finalAnswer}` : ''}

[Wolfram 전체 풀이 흐름]
${stepsContext}

[사용자가 방금 터치한 대상 블록]
- 제목: ${req.targetStep.title}
- 내용: ${req.targetStep.content}
- 수식/원문: ${req.targetStep.rawPlaintext}

${historyText ? `[이전 대화 내역]\n${historyText}\n\n` : ''}${
    req.followUpQuestion
      ? `[학생의 후속 질문]\n${req.followUpQuestion}`
      : '위에서 사용자가 터치한 단계가 왜 이렇게 전개되는지 초보자도 단번에 이해할 수 있도록 세부 해설을 작성해 주세요.'
  }`;

  return { systemInstruction, userPrompt };
}

function getDemoFallbackText(req: ExplainStepRequest): string {
  const demo = req.demoId ? getDemoProblemById(req.demoId) : undefined;
  const preset = demo?.stepExplanations[req.targetStep.id];

  if (req.followUpQuestion && demo) {
    const q = req.followUpQuestion.trim();
    if (/유사|연습/.test(q)) {
      return `### 유사 연습문제 (도서관 자습용)
방금 살펴본 **${req.targetStep.title}** 원리를 그대로 적용할 수 있는 문제입니다.

1. 기본 연습: 원래 식의 계수나 차수를 조금 바꾼 문제를 직접 풀어보세요.
   - 예: $\\int x e^{2x} \\, dx$ (부분적분) 또는 $3x^2 - 7x + 2 = 0$
2. 풀이 힌트: **${req.targetStep.title}**에서 사용한 핵심 규칙을 첫 줄에 먼저 적어두고 시작하면 실수를 줄일 수 있습니다.`;
    }
    if (/쉽게|직관/.test(q)) {
      return `### 더 직관적인 비유로 이해하기
**${req.targetStep.title}** 단계는 한마디로 **"복잡한 식을 내가 이미 외우고 있는 기본 공식 모양으로 모양만 갈아끼우는 과정"**입니다.

${preset ? preset.split('###')[1] ? `핵심만 다시 짚으면:\n${preset.split('###')[1].replace(/^[^\n]*\n/, '')}` : preset : `현재 식 \`${req.targetStep.rawPlaintext}\`에서 변수가 묶인 부분만 먼저 떼어내어 보세요.`}`;
    }
    return `### 질문에 대한 Hydrogen 답변
"${q}"에 대해 **${req.targetStep.title}** 맥락에서 설명드릴게요.

현재 단계의 식은 다음과 같습니다:
$$${req.targetStep.mathLatex || req.targetStep.rawPlaintext}$$

${preset || '이 변형은 등식 또는 항등식의 성질을 유지하면서 다음 단계의 계산이 단순해지도록 정리한 것입니다.'}

추가로 헷갈리는 기호나 부호가 있다면 해당 부분을 콕 집어 질문해 주세요.`;
  }

  if (preset) {
    return preset;
  }

  return `### 이 단계의 핵심
선택하신 **${req.targetStep.title}** 단계는 전체 풀이(\`${req.wolframQuery}\`)에서 핵심적인 식 변형을 수행하는 구간입니다.

### 수식 확인
$$${req.targetStep.mathLatex || req.targetStep.rawPlaintext}$$

### 실전 포인트
API 설정에서 \`GEMINI_API_KEY\`를 연결하면 모든 임의의 문제에 대해 **Gemini 4 Hydrogen**이 생략된 중간 계산까지 실시간으로 풀어드립니다.`;
}

export async function streamStepExplanation(
  req: ExplainStepRequest,
  apiKey: string | undefined,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<{ usedDemo: boolean }> {
  // If demo problem and no API key, or explicit demo fallback when API key is missing
  if (!apiKey) {
    const demoText = getDemoFallbackText(req);
    const tokens = demoText.match(/[\s\S]{1,24}/g) || [demoText];
    for (const token of tokens) {
      if (signal?.aborted) break;
      onChunk(token);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    return { usedDemo: true };
  }

  const ai = new GoogleGenAI({ apiKey });
  const { systemInstruction, userPrompt } = buildStepExplainPrompt(req);

  const responseStream = await ai.models.generateContentStream({
    model: DEFAULT_HYDROGEN_MODEL,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.25,
      thinkingConfig: {
        thinkingLevel: mapThinkingLevel(req.thinkingLevel),
      },
    },
  });

  for await (const chunk of responseStream) {
    if (signal?.aborted) break;
    if (chunk.text) {
      onChunk(chunk.text);
    }
  }

  return { usedDemo: false };
}

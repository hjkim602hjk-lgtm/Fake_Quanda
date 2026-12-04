import type { SolutionStep, WolframPlot, WolframPodSummary, WolframSolveResult } from '../types.js';

interface RawState {
  name?: string;
  input?: string;
}

interface RawSubpod {
  title?: string;
  plaintext?: string;
  img?: {
    src?: string;
    alt?: string;
  };
}

interface RawPod {
  id?: string;
  title?: string;
  primary?: boolean;
  subpods?: RawSubpod[];
  states?: RawState[] | RawState;
}

export interface RawWolframResponse {
  queryresult?: {
    success?: boolean;
    error?: boolean | { msg?: string };
    didyoumeans?:
      | { val?: string }
      | Array<{ val?: string }>;
    pods?: RawPod[];
  };
}

const HINT_TITLE_MAP: Array<[RegExp, string]> = [
  [/integrate by parts/i, '부분적분 공식 적용'],
  [/substitution|let u =/i, '치환적분 변수 설정'],
  [/power rule/i, '거듭제곱 미분/적분 법칙'],
  [/product rule/i, '곱의 미분법 적용'],
  [/quotient rule/i, '몫의 미분법 적용'],
  [/chain rule/i, '연쇄법칙(합성함수 미분)'],
  [/divide both sides/i, '양변을 계수로 나누기'],
  [/multiply both sides/i, '양변에 식 곱하기'],
  [/add .* to both sides/i, '양변에 항 더하기 (이항)'],
  [/subtract .* from both sides/i, '양변에서 항 빼기 (이항)'],
  [/take the square root/i, '양변에 제곱근 취하기'],
  [/constant of integration/i, '적분상수 C 추가'],
  [/factor/i, '인수분해 또는 공통인수 묶기'],
  [/expand/i, '식 전개하기'],
  [/simplify/i, '식 간단히 정리하기'],
  [/evaluate|substitute/i, '값 대입 및 계산'],
  [/derivative/i, '도함수 계산'],
  [/integral of/i, '기본 적분 계산'],
  [/quadratic formula/i, '근의 공식 적용'],
];

function summarizeHintTitle(line: string, index: number): string {
  const cleaned = line.replace(/^Hint:\s*/i, '').replace(/\|/g, '').trim();
  for (const [pattern, koreanTitle] of HINT_TITLE_MAP) {
    if (pattern.test(cleaned)) {
      return koreanTitle;
    }
  }
  if (!cleaned) {
    return `단계 ${index}`;
  }
  return cleaned.length > 56 ? `${cleaned.slice(0, 53)}...` : cleaned;
}

export function formatWolframMathToDisplay(raw: string): string {
  let text = raw.trim();
  if (!text) return '';

  const converted = text
    .replace(/\bintegral\b/gi, '\\int ')
    .replace(/\bd\/dx\b/gi, '\\frac{d}{dx}')
    .replace(/\bpi\b/g, '\\pi ')
    .replace(/\binfinity\b/gi, '\\infty ')
    .replace(/±/g, '\\pm ')
    .replace(/->/g, '\\to ')
    .replace(/sqrt\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/\bconstant\b/gi, 'C');

  return converted;
}

export function findStepByStepPodState(rawData: RawWolframResponse): string | undefined {
  const pods = rawData.queryresult?.pods ?? [];
  for (const pod of pods) {
    const states = Array.isArray(pod.states)
      ? pod.states
      : pod.states
        ? [pod.states]
        : [];
    for (const state of states) {
      if (state.name && /step-by-step/i.test(state.name) && state.input) {
        return state.input;
      }
    }
  }
  return undefined;
}

function splitStepByStepPlaintext(
  plaintext: string,
  podTitle: string,
  imageUrl?: string,
  imageAlt?: string,
): SolutionStep[] {
  const normalized = plaintext.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const body = normalized.replace(/^Possible intermediate steps:\s*/i, '').trim();
  const lines = body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== '|' && !/^Answer:?$/i.test(line));

  const chunks: Array<{ hint?: string; mathLines: string[]; rawLines: string[] }> = [];
  let current: { hint?: string; mathLines: string[]; rawLines: string[] } | null = null;

  const isInstructionLine = (line: string): boolean => {
    if (/^Hint:/i.test(line)) return true;
    // Prose description lines typically contain words with spaces and end with ':' or '.'
    const hasSentenceEnding = /[:.]$/.test(line);
    const hasProseWords = /\b(the|for|where|then|factor|divide|multiply|add|subtract|integrate|differentiate|simplify|expand|rewrite|take|solve|substitute|set|find|apply|using|note|both|sides)\b/i.test(
      line,
    );
    return hasSentenceEnding && hasProseWords;
  };

  for (const line of lines) {
    if (isInstructionLine(line)) {
      if (current && (current.mathLines.length > 0 || current.hint)) {
        chunks.push(current);
      }
      current = {
        hint: line.replace(/^Hint:\s*/i, '').replace(/\|/g, '').trim(),
        mathLines: [],
        rawLines: [line],
      };
    } else {
      if (!current) {
        current = { mathLines: [], rawLines: [] };
      }
      current.mathLines.push(line);
      current.rawLines.push(line);
    }
  }

  if (current && (current.mathLines.length > 0 || current.hint)) {
    chunks.push(current);
  }

  // Fallback if everything was merged into 1 huge chunk with multiple lines
  if (chunks.length === 1 && chunks[0].mathLines.length > 3 && !chunks[0].hint) {
    return chunks[0].mathLines.map((line, idx) => ({
      id: `step-${idx + 1}`,
      stepNumber: idx + 1,
      title: `풀이 단계 ${idx + 1}`,
      content: `식 변형 과정 ${idx + 1}단계입니다.`,
      mathLatex: formatWolframMathToDisplay(line),
      rawPlaintext: line,
      imageUrl: idx === 0 ? imageUrl : undefined,
      imageAlt,
      podTitle,
    }));
  }

  return chunks.map((chunk, idx) => {
    const stepNumber = idx + 1;
    const rawMath = chunk.mathLines.join(' \n ').trim();
    const title = chunk.hint
      ? summarizeHintTitle(chunk.hint, stepNumber)
      : `풀이 단계 ${stepNumber}`;
    const content = chunk.hint
      ? chunk.hint
      : `수식을 다음 형태로 변형합니다.`;

    return {
      id: `step-${stepNumber}`,
      stepNumber,
      title,
      content,
      mathLatex: rawMath ? formatWolframMathToDisplay(rawMath) : undefined,
      rawPlaintext: chunk.rawLines.join('\n'),
      imageUrl: idx === 0 ? imageUrl : undefined,
      imageAlt,
      podTitle,
    };
  });
}

export function parseWolframResponse(
  rawData: RawWolframResponse,
  query: string,
): WolframSolveResult {
  const qr = rawData.queryresult;
  if (!qr || qr.error) {
    const errMsg =
      typeof qr?.error === 'object' && qr.error?.msg
        ? qr.error.msg
        : 'Wolfram Alpha API 요청을 처리하지 못했습니다.';
    return {
      success: false,
      query,
      stepByStepAvailable: false,
      steps: [],
      plots: [],
      otherPods: [],
      error: errMsg,
    };
  }

  const didYouMeanRaw = qr.didyoumeans;
  const didYouMean = Array.isArray(didYouMeanRaw)
    ? didYouMeanRaw.map((d) => d.val).filter((v): v is string => Boolean(v))
    : didYouMeanRaw?.val
      ? [didYouMeanRaw.val]
      : undefined;

  if (!qr.success) {
    return {
      success: false,
      query,
      stepByStepAvailable: false,
      steps: [],
      plots: [],
      otherPods: [],
      didYouMean,
      error:
        'Wolfram Alpha가 이 수식을 해석하지 못했습니다. 상단 쿼리를 영문 수식 형태로 수정해 다시 시도해 보세요.',
    };
  }

  const pods = qr.pods ?? [];
  let inputInterpretation: string | undefined;
  let finalAnswer: string | undefined;
  let finalAnswerLatex: string | undefined;
  let steps: SolutionStep[] = [];
  let stepByStepAvailable = false;
  const plots: WolframPlot[] = [];
  const otherPods: WolframPodSummary[] = [];
  const fallbackStepCandidates: SolutionStep[] = [];

  for (const pod of pods) {
    const podId = pod.id ?? '';
    const podTitle = pod.title ?? 'Result';
    const subpods = pod.subpods ?? [];

    if (podId === 'Input' || /^Input( interpretation)?$/i.test(podTitle)) {
      const firstText = subpods.find((s) => s.plaintext)?.plaintext?.trim();
      if (firstText) inputInterpretation = firstText;
      continue;
    }

    if (/plot|numberline|graph/i.test(podId) || /plot|number line/i.test(podTitle)) {
      for (const sub of subpods) {
        if (sub.img?.src) {
          plots.push({
            title: sub.title || podTitle,
            imageUrl: sub.img.src,
            alt: sub.img.alt || podTitle,
          });
        }
      }
      continue;
    }

    // Look for explicit Step-by-step subpod
    let podHadSteps = false;
    for (const sub of subpods) {
      const isStepSubpod =
        /step-by-step/i.test(sub.title ?? '') ||
        /Possible intermediate steps:/i.test(sub.plaintext ?? '');

      if (isStepSubpod && sub.plaintext) {
        const parsedSteps = splitStepByStepPlaintext(
          sub.plaintext,
          podTitle,
          sub.img?.src,
          sub.img?.alt,
        );
        if (parsedSteps.length > 0) {
          steps = parsedSteps;
          stepByStepAvailable = true;
          podHadSteps = true;
        }
      }
    }

    // Primary / Final answer extraction
    const nonStepSubpods = subpods.filter(
      (s) =>
        !/step-by-step/i.test(s.title ?? '') &&
        !/Possible intermediate steps:/i.test(s.plaintext ?? ''),
    );

    if (
      !finalAnswer &&
      (pod.primary ||
        /^(Result|Results|Solution|Indefinite integral|Definite integral|Derivative|Roots|Real roots|Exact result|Local extrema)$/i.test(
          podTitle,
        ))
    ) {
      const answerText = nonStepSubpods
        .map((s) => s.plaintext?.trim())
        .filter((v): v is string => Boolean(v))
        .join(' , ');
      if (answerText) {
        finalAnswer = answerText;
        finalAnswerLatex = formatWolframMathToDisplay(answerText);
      }
    }

    // Collect fallback touchable cards if Pro step-by-step isn't available
    for (const sub of nonStepSubpods) {
      const pt = sub.plaintext?.trim();
      if (!pt && !sub.img?.src) continue;
      const idx = fallbackStepCandidates.length + 1;
      fallbackStepCandidates.push({
        id: `pod-${idx}`,
        stepNumber: idx,
        title: sub.title ? `${podTitle} · ${sub.title}` : podTitle,
        content: `Wolfram Alpha의 '${podTitle}' 결과 블록입니다. 터치하면 Hydrogen이 이 결과의 의미와 유도 과정을 자세히 설명합니다.`,
        mathLatex: pt ? formatWolframMathToDisplay(pt) : undefined,
        rawPlaintext: pt || sub.img?.alt || podTitle,
        imageUrl: sub.img?.src,
        imageAlt: sub.img?.alt,
        podTitle,
        isSummaryFallback: true,
      });
    }

    if (!podHadSteps && nonStepSubpods.length > 0) {
      otherPods.push({
        id: podId || podTitle,
        title: podTitle,
        subpods: nonStepSubpods.map((s) => ({
          title: s.title ?? '',
          plaintext: s.plaintext ?? '',
          imageUrl: s.img?.src,
        })),
      });
    }
  }

  if (!stepByStepAvailable && fallbackStepCandidates.length > 0) {
    steps = fallbackStepCandidates;
  }

  if (!finalAnswer && steps.length > 0) {
    const last = steps[steps.length - 1];
    finalAnswer = last.rawPlaintext;
    finalAnswerLatex = last.mathLatex;
  }

  return {
    success: true,
    query,
    inputInterpretation,
    finalAnswer,
    finalAnswerLatex,
    stepByStepAvailable,
    steps,
    plots,
    otherPods,
    didYouMean,
  };
}

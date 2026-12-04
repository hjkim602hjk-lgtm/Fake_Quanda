import type { WolframSolveResult } from '../types.js';
import {
  findStepByStepPodState,
  parseWolframResponse,
  type RawWolframResponse,
} from './wolframParser.js';

const WOLFRAM_ENDPOINT = 'https://api.wolframalpha.com/v2/query';

async function fetchWolframRaw(
  appId: string,
  input: string,
  podstate: string,
): Promise<RawWolframResponse> {
  const url = new URL(WOLFRAM_ENDPOINT);
  url.searchParams.set('appid', appId);
  url.searchParams.set('input', input);
  url.searchParams.set('output', 'json');
  url.searchParams.set('format', 'plaintext,image');
  url.searchParams.set('podstate', podstate);
  url.searchParams.set('scantimeout', '12');
  url.searchParams.set('podtimeout', '12');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Wolfram Alpha HTTP ${response.status}: ${body.slice(0, 200)}`);
  }

  return (await response.json()) as RawWolframResponse;
}

export async function queryWolframAlpha(
  query: string,
  appId: string,
): Promise<WolframSolveResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      success: false,
      query: '',
      stepByStepAvailable: false,
      steps: [],
      plots: [],
      otherPods: [],
      error: 'Wolfram Alpha에 전달할 수식 쿼리가 비어 있습니다.',
    };
  }

  // Pass 1: standard Step-by-step solution podstate request
  const pass1Raw = await fetchWolframRaw(appId, trimmed, 'Step-by-step solution');
  const pass1Parsed = parseWolframResponse(pass1Raw, trimmed);

  if (!pass1Parsed.success || pass1Parsed.stepByStepAvailable) {
    return pass1Parsed;
  }

  // Pass 2: check if a pod advertises a specific podstate like "Result__Step-by-step solution"
  const discoveredState = findStepByStepPodState(pass1Raw);
  if (discoveredState && discoveredState !== 'Step-by-step solution') {
    const pass2Raw = await fetchWolframRaw(appId, trimmed, discoveredState);
    const pass2Parsed = parseWolframResponse(pass2Raw, trimmed);
    if (pass2Parsed.success && pass2Parsed.stepByStepAvailable) {
      return pass2Parsed;
    }
  }

  return pass1Parsed;
}

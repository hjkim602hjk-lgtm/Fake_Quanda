import { describe, expect, it } from 'vitest';
import {
  findStepByStepPodState,
  parseWolframResponse,
  type RawWolframResponse,
} from '../server/services/wolframParser.js';

describe('wolframParser', () => {
  it('parses Wolfram step-by-step plaintext into discrete touchable steps', () => {
    const raw: RawWolframResponse = {
      queryresult: {
        success: true,
        pods: [
          {
            id: 'Input',
            title: 'Input',
            subpods: [{ plaintext: 'integral x e^x dx' }],
          },
          {
            id: 'IndefiniteIntegral',
            title: 'Indefinite integral',
            primary: true,
            subpods: [
              {
                title: '',
                plaintext: 'e^x (x - 1) + constant',
              },
              {
                title: 'Step-by-step solution',
                plaintext: [
                  'Possible intermediate steps:',
                  'For the integrand x e^x, integrate by parts:',
                  'integral x e^x dx = x e^x - integral e^x dx',
                  'Hint: | The integral of e^x is e^x.',
                  '= x e^x - e^x',
                  'Hint: | Factor out e^x and add the constant of integration.',
                  '= e^x (x - 1) + constant',
                ].join('\n'),
              },
            ],
          },
        ],
      },
    };

    const parsed = parseWolframResponse(raw, 'integrate x * e^x dx');
    expect(parsed.success).toBe(true);
    expect(parsed.stepByStepAvailable).toBe(true);
    expect(parsed.steps.length).toBe(3);
    expect(parsed.steps[0].title).toBe('부분적분 공식 적용');
    expect(parsed.steps[1].title).toBe('기본 적분 계산');
    expect(parsed.steps[2].title).toBe('적분상수 C 추가');
    expect(parsed.finalAnswer).toBe('e^x (x - 1) + constant');
  });

  it('finds step-by-step podstate input from pod states', () => {
    const raw: RawWolframResponse = {
      queryresult: {
        success: true,
        pods: [
          {
            id: 'Result',
            title: 'Result',
            states: [
              { name: 'Approximate form', input: 'Result__Approximate form' },
              { name: 'Step-by-step solution', input: 'Result__Step-by-step solution' },
            ],
          },
        ],
      },
    };

    expect(findStepByStepPodState(raw)).toBe('Result__Step-by-step solution');
  });

  it('falls back to touchable result pods when step-by-step subpod is absent', () => {
    const raw: RawWolframResponse = {
      queryresult: {
        success: true,
        pods: [
          {
            id: 'Solution',
            title: 'Solution',
            primary: true,
            subpods: [{ plaintext: 'x = 3' }, { plaintext: 'x = -1/2' }],
          },
        ],
      },
    };

    const parsed = parseWolframResponse(raw, 'solve 2x^2 - 5x - 3 = 0');
    expect(parsed.success).toBe(true);
    expect(parsed.stepByStepAvailable).toBe(false);
    expect(parsed.steps.length).toBe(2);
    expect(parsed.steps[0].isSummaryFallback).toBe(true);
    expect(parsed.finalAnswer).toContain('x = 3');
  });

  it('returns didYouMean suggestions when Wolfram cannot interpret query', () => {
    const raw: RawWolframResponse = {
      queryresult: {
        success: false,
        didyoumeans: [{ val: 'integrate x^2 dx' }],
      },
    };

    const parsed = parseWolframResponse(raw, 'integrte x^2');
    expect(parsed.success).toBe(false);
    expect(parsed.didYouMean).toEqual(['integrate x^2 dx']);
  });
});

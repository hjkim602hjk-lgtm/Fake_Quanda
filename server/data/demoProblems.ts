import type { RecognizeResponse, WolframSolveResult } from '../types.js';

export interface DemoProblem {
  id: string;
  label: string;
  shortFormula: string;
  subject: string;
  recognition: RecognizeResponse;
  wolfram: WolframSolveResult;
  stepExplanations: Record<string, string>;
}

export const DEMO_PROBLEMS: DemoProblem[] = [
  {
    id: 'calculus-integral',
    label: '부분적분 기본 문제',
    shortFormula: '\\int x e^x \\, dx',
    subject: '미적분학',
    recognition: {
      problemText: '다음 부정적분을 구하시오: ∫ x e^x dx',
      problemLatex: '\\int x e^x \\, dx',
      wolframQuery: 'integrate x * e^x dx',
      subject: '미적분학 · 부정적분',
      note: '다항함수 x와 지수함수 e^x의 곱 형태이므로 부분적분법을 적용합니다.',
      isDemo: true,
    },
    wolfram: {
      success: true,
      query: 'integrate x * e^x dx',
      inputInterpretation: '∫ x e^x dx',
      finalAnswer: 'e^x (x - 1) + constant',
      finalAnswerLatex: 'e^x (x - 1) + C',
      stepByStepAvailable: true,
      isDemo: true,
      demoId: 'calculus-integral',
      steps: [
        {
          id: 'step-1',
          stepNumber: 1,
          title: '부분적분 공식 선택 (LIATE 법칙)',
          content: '다항함수 $x$를 미분할 함수 $u$로, 지수함수 $e^x$를 적분할 함수 $dv$로 둡니다.',
          mathLatex: 'u = x, \\quad dv = e^x \\, dx',
          rawPlaintext: 'For the integrand x e^x, integrate by parts: integral u dv = u v - integral v du, where u = x and dv = e^x dx.',
          podTitle: 'Indefinite integral',
        },
        {
          id: 'step-2',
          stepNumber: 2,
          title: 'du와 v 계산하기',
          content: '$u$를 미분하여 $du$를 구하고, $dv$를 적분하여 $v$를 구합니다.',
          mathLatex: 'du = dx, \\quad v = \\int e^x \\, dx = e^x',
          rawPlaintext: 'Then du = dx and v = e^x.',
          podTitle: 'Indefinite integral',
        },
        {
          id: 'step-3',
          stepNumber: 3,
          title: '부분적분 공식에 대입',
          content: '$\\int u \\, dv = uv - \\int v \\, du$에 계산한 식을 대입합니다.',
          mathLatex: '\\int x e^x \\, dx = x e^x - \\int e^x \\, dx',
          rawPlaintext: 'integral x e^x dx = x e^x - integral e^x dx',
          podTitle: 'Indefinite integral',
        },
        {
          id: 'step-4',
          stepNumber: 4,
          title: '남은 지수함수 적분 계산',
          content: '$e^x$의 부정적분은 $e^x$ 자기 자신이므로 두 번째 항을 계산합니다.',
          mathLatex: '= x e^x - e^x',
          rawPlaintext: 'The integral of e^x is e^x: = x e^x - e^x',
          podTitle: 'Indefinite integral',
        },
        {
          id: 'step-5',
          stepNumber: 5,
          title: '공통인수 묶기 및 적분상수 C 추가',
          content: '공통인수 $e^x$로 묶고 부정적분의 임의 상수 $C$를 붙입니다.',
          mathLatex: '= e^x(x - 1) + C',
          rawPlaintext: 'Factor out e^x and add the constant of integration: = e^x (x - 1) + constant',
          podTitle: 'Indefinite integral',
        },
      ],
      plots: [],
      otherPods: [
        {
          id: 'AlternateForm',
          title: 'Alternate form',
          subpods: [
            {
              title: '',
              plaintext: 'x e^x - e^x + constant',
            },
          ],
        },
        {
          id: 'Derivative',
          title: 'Derivative check',
          subpods: [
            {
              title: '',
              plaintext: 'd/dx (e^x (x - 1)) = x e^x',
            },
          ],
        },
      ],
    },
    stepExplanations: {
      'step-1': `### 이 단계의 핵심
부분적분법에서는 **어떤 함수를 $u$(미분)로 두고, 어떤 함수를 $dv$(적분)로 둘지** 결정하는 것이 절반입니다.

### 사용된 공식 · 개념
**로다삼지 (LIATE) 우선순위**에서 미분하기 쉬운 $u$의 순서는 다음과 같습니다.
- 로그함수(L) → 역삼각함수(I) → **다항함수(A)** → 삼각함수(T) → **지수함수(E)**

여기서 $x$는 다항함수(A)이고 $e^x$는 지수함수(E)이므로, $u = x$, $dv = e^x \\, dx$로 선택합니다.

### 왜 반대로 두면 안 될까요?
만약 $u = e^x$, $dv = x \\, dx$로 두면 $v = \\frac{1}{2}x^2$이 되어 적분식이 $\\int \\frac{1}{2}x^2 e^x \\, dx$로 오히려 차수가 커집니다.

### 도서관 체크포인트 (실수 주의)
$u = x$는 한 번 미분하면 상수 $1$이 되어 적분에서 사라진다는 점이 핵심 직관입니다.`,

      'step-2': `### 이 단계의 핵심
설정한 $u$와 $dv$로부터 공식 대입에 필요한 $du$와 $v$를 각각 구하는 단계입니다.

### 생략된 중간 전개
1. $u = x$의 양변을 $x$에 대해 미분하면 $\\frac{du}{dx} = 1$, 따라서 미분형식으로 쓰면 다음과 같습니다.
$$du = 1 \\cdot dx = dx$$
2. $dv = e^x \\, dx$의 양변을 적분하면 $v$를 얻습니다.
$$v = \\int e^x \\, dx = e^x$$

### 도서관 체크포인트 (실수 주의)
여기서는 중간 계산 단계이므로 적분상수 $+ C$를 $v$에 붙이지 않고, 마지막 최종 식에만 한 번 $+ C$를 붙입니다.`,

      'step-3': `### 이 단계의 핵심
곱의 미분법 $(uv)' = u'v + uv'$의 양변을 적분해 얻은 **부분적분 항등식**에 대입합니다.

### 사용된 공식 · 개념
$$\\int u \\, dv = u v - \\int v \\, du$$

### 생략된 중간 전개
- $u = x$, $v = e^x$, $du = dx$를 차례대로 끼워 넣습니다.
$$\\int x e^x \\, dx = (x)(e^x) - \\int (e^x)(dx) = x e^x - \\int e^x \\, dx$$

### 도서관 체크포인트 (실수 주의)
가운데 부호가 반드시 **마이너스($-$)**입니다. $+ \\int v \\, du$로 적는 실수가 가장 많습니다.`,

      'step-4': `### 이 단계의 핵심
부분적분 결과로 남은 두 번째 적분 $\\int e^x \\, dx$가 기본 적분 공식만으로 바로 해결됩니다.

### 생략된 중간 전개
지수함수 $e^x$는 도함수가 자기 자신($(e^x)' = e^x$)이므로 부정적분 역시 $e^x$입니다.
$$x e^x - \\int e^x \\, dx = x e^x - e^x$$

### 도서관 체크포인트 (실수 주의)
앞의 항 $x e^x$는 이미 적분이 끝난 항이므로 다시 적분하지 않도록 주의하세요.`,

      'step-5': `### 이 단계의 핵심
식을 보기 좋게 인수분해하고, 부정적분에서 빠뜨릴 수 없는 적분상수 $C$를 명시합니다.

### 생략된 중간 전개
$$x e^x - e^x = e^x \\cdot x - e^x \\cdot 1 = e^x(x - 1)$$
모든 상수는 미분하면 $0$이 되므로 일반해를 위해 $+ C$를 더합니다.
$$\\therefore \\; e^x(x - 1) + C$$

### 도서관 체크포인트 (실수 주의)
검산은 5초면 충분합니다. $e^x(x-1)$을 곱의 미분법으로 미분하면 $e^x(x-1) + e^x(1) = x e^x$가 정확히 나옵니다.`,

      'final-answer': `### 최종 정답 검산
구한 원시함수 $F(x) = e^x(x - 1) + C$를 미분하여 피적분함수 $x e^x$가 되는지 확인합니다.
$$F'(x) = (e^x)'(x-1) + e^x(x-1)' = e^x(x-1) + e^x \\cdot 1 = x e^x$$
정확히 일치하므로 완벽한 해답입니다.`,
    },
  },
  {
    id: 'algebra-quadratic',
    label: '이차방정식 완전제곱·인수분해',
    shortFormula: '2x^2 - 5x - 3 = 0',
    subject: '대수학',
    recognition: {
      problemText: '이차방정식 2x^2 - 5x - 3 = 0의 해를 구하시오.',
      problemLatex: '2x^2 - 5x - 3 = 0',
      wolframQuery: 'solve 2x^2 - 5x - 3 = 0',
      subject: '대수학 · 이차방정식',
      note: '최고차항 계수가 2인 이차방정식입니다. 인수분해 또는 근의 공식을 사용할 수 있습니다.',
      isDemo: true,
    },
    wolfram: {
      success: true,
      query: 'solve 2x^2 - 5x - 3 = 0',
      inputInterpretation: '2x^2 - 5x - 3 = 0',
      finalAnswer: 'x = -1/2 or x = 3',
      finalAnswerLatex: 'x = -\\frac{1}{2}, \\quad x = 3',
      stepByStepAvailable: true,
      isDemo: true,
      demoId: 'algebra-quadratic',
      steps: [
        {
          id: 'step-1',
          stepNumber: 1,
          title: '최고차항 계수로 나누거나 인수분해 탐색',
          content: '양변을 $2$로 나누어 완전제곱식 준비를 하거나, 곱이 $-6$이고 합이 $-5$인 두 수를 찾습니다.',
          mathLatex: 'x^2 - \\frac{5}{2}x - \\frac{3}{2} = 0',
          rawPlaintext: 'Divide both sides by 2: x^2 - (5 x)/2 - 3/2 = 0',
          podTitle: 'Results',
        },
        {
          id: 'step-2',
          stepNumber: 2,
          title: '상수항 이항하기',
          content: '상수항 $-\\frac{3}{2}$를 우변으로 옮깁니다.',
          mathLatex: 'x^2 - \\frac{5}{2}x = \\frac{3}{2}',
          rawPlaintext: 'Add 3/2 to both sides: x^2 - (5 x)/2 = 3/2',
          podTitle: 'Results',
        },
        {
          id: 'step-3',
          stepNumber: 3,
          title: '완전제곱식을 만들기 위한 상수 더하기',
          content: '$x$의 계수의 절반 $(-\\frac{5}{4})$의 제곱인 $\\frac{25}{16}$을 양변에 더합니다.',
          mathLatex: 'x^2 - \\frac{5}{2}x + \\frac{25}{16} = \\frac{3}{2} + \\frac{25}{16} = \\frac{49}{16}',
          rawPlaintext: 'Add 25/16 to both sides: x^2 - (5 x)/2 + 25/16 = 49/16',
          podTitle: 'Results',
        },
        {
          id: 'step-4',
          stepNumber: 4,
          title: '제곱 형태로 묶고 양변에 제곱근 취하기',
          content: '좌변을 완전제곱식으로 묶은 뒤 양변의 제곱근을 구합니다.',
          mathLatex: '\\left(x - \\frac{5}{4}\\right)^2 = \\frac{49}{16} \\implies x - \\frac{5}{4} = \\pm \\frac{7}{4}',
          rawPlaintext: 'Write the left hand side as a square and take the square root of both sides: x - 5/4 = ±7/4',
          podTitle: 'Results',
        },
        {
          id: 'step-5',
          stepNumber: 5,
          title: '각 부호에 대해 x 정리하기',
          content: '양변에 $\\frac{5}{4}$를 더해 두 실근을 확정합니다.',
          mathLatex: 'x = \\frac{5 + 7}{4} = 3 \\quad \\text{또는} \\quad x = \\frac{5 - 7}{4} = -\\frac{1}{2}',
          rawPlaintext: 'x = 3 or x = -1/2',
          podTitle: 'Results',
        },
      ],
      plots: [],
      otherPods: [
        {
          id: 'Factorization',
          title: 'Factorization',
          subpods: [{ title: '', plaintext: '(2x + 1)(x - 3) = 0' }],
        },
        {
          id: 'Discriminant',
          title: 'Discriminant',
          subpods: [{ title: '', plaintext: 'Δ = (-5)^2 - 4(2)(-3) = 49' }],
        },
      ],
    },
    stepExplanations: {
      'step-1': `### 이 단계의 핵심
Wolfram Alpha는 일반화된 절차로 **완전제곱식(Completing the Square)**을 사용합니다. 이를 위해 최고차항 $x^2$의 계수를 $1$로 만듭니다.

### 생략된 중간 전개
$$\\frac{2x^2}{2} - \\frac{5x}{2} - \\frac{3}{2} = \\frac{0}{2} \\implies x^2 - \\frac{5}{2}x - \\frac{3}{2} = 0$$

### 빠른 대안 (인수분해)
시험에서는 $2x^2 - 5x - 3 = (2x + 1)(x - 3) = 0$으로 바로 인수분해하는 것이 더 빠릅니다.`,
      'step-2': `### 이 단계의 핵심
좌변에는 $x$가 포함된 항만 남기고, 기존 상수항을 우변으로 보냅니다.

### 생략된 중간 전개
$$x^2 - \\frac{5}{2}x - \\frac{3}{2} + \\frac{3}{2} = 0 + \\frac{3}{2} \\implies x^2 - \\frac{5}{2}x = \\frac{3}{2}$$`,
      'step-3': `### 이 단계의 핵심
$x^2 + bx$를 $(x + \\frac{b}{2})^2$ 꼴로 만들려면 항상 $(\\frac{b}{2})^2$을 양변에 더해야 합니다.

### 생략된 중간 전개
- 여기서 $b = -\\frac{5}{2}$이므로 절반은 $\\frac{b}{2} = -\\frac{5}{4}$입니다.
- 제곱한 값: $\\left(-\\frac{5}{4}\\right)^2 = \\frac{25}{16}$
- 우변 통분: $\\frac{3}{2} + \\frac{25}{16} = \\frac{24}{16} + \\frac{25}{16} = \\frac{49}{16}$

### 도서관 체크포인트 (실수 주의)
등식의 성질상 좌변에만 더하고 우변에 더하지 않는 실수를 주의하세요.`,
      'step-4': `### 이 단계의 핵심
완전제곱의 결과 $\\frac{49}{16} = (\\frac{7}{4})^2$이므로 깔끔한 유리수 제곱근이 나옵니다.

### 사용된 공식 · 개념
$A^2 = k \\;(k > 0) \\implies A = \\pm \\sqrt{k}$

### 도서관 체크포인트 (실수 주의)
제곱근을 취할 때 반드시 **$\\pm$ 두 부호**를 모두 챙겨야 두 개의 근을 잃어버리지 않습니다.`,
      'step-5': `### 이 단계의 핵심
마지막으로 $-\\frac{5}{4}$를 우변으로 이항하여 각각의 해를 기약분수로 정리합니다.

### 생략된 중간 전개
1. $(+)$ 경우: $x = \\frac{5}{4} + \\frac{7}{4} = \\frac{12}{4} = 3$
2. $(-)$ 경우: $x = \\frac{5}{4} - \\frac{7}{4} = -\\frac{2}{4} = -\\frac{1}{2}$`,
      'final-answer': `### 최종 정답 검산
두 근 $x = 3$, $x = -\\frac{1}{2}$를 원래 식 $2x^2 - 5x - 3 = 0$에 대입합니다.
- $x = 3$: $2(9) - 5(3) - 3 = 18 - 15 - 3 = 0$
- $x = -\\frac{1}{2}$: $2(\\frac{1}{4}) - 5(-\\frac{1}{2}) - 3 = \\frac{1}{2} + \\frac{5}{2} - 3 = 0$`,
    },
  },
  {
    id: 'calculus-extrema',
    label: '삼차함수 극댓값 · 극솟값',
    shortFormula: 'f(x) = 2x^3 - 9x^2 + 12x - 5',
    subject: '미적분학',
    recognition: {
      problemText: '함수 f(x) = 2x^3 - 9x^2 + 12x - 5의 극댓값과 극솟값을 구하시오.',
      problemLatex: 'f(x) = 2x^3 - 9x^2 + 12x - 5',
      wolframQuery: 'local extrema 2x^3 - 9x^2 + 12x - 5',
      subject: '미적분학 · 도함수의 활용',
      note: '도함수 f\'(x) = 0이 되는 임계점을 찾은 뒤 부호 변화 또는 이계도함수로 극대/극소를 판정합니다.',
      isDemo: true,
    },
    wolfram: {
      success: true,
      query: 'local extrema 2x^3 - 9x^2 + 12x - 5',
      inputInterpretation: 'extrema(2x^3 - 9x^2 + 12x - 5)',
      finalAnswer: 'max at x = 1 (y = 0), min at x = 2 (y = -1)',
      finalAnswerLatex: '\\text{극댓값 } f(1) = 0, \\quad \\text{극솟값 } f(2) = -1',
      stepByStepAvailable: true,
      isDemo: true,
      demoId: 'calculus-extrema',
      steps: [
        {
          id: 'step-1',
          stepNumber: 1,
          title: '일계도함수 f\'(x) 구하기',
          content: '다항함수의 미분법 $(x^n)\' = n x^{n-1}$을 각 항에 적용합니다.',
          mathLatex: "f'(x) = 6x^2 - 18x + 12",
          rawPlaintext: 'Find the first derivative: f\'(x) = 6x^2 - 18x + 12',
          podTitle: 'Local extrema',
        },
        {
          id: 'step-2',
          stepNumber: 2,
          title: 'f\'(x) = 0인 임계점(Critical Points) 찾기',
          content: '공통인수 $6$으로 묶고 인수분해하여 접선의 기울기가 $0$인 $x$를 구합니다.',
          mathLatex: "6(x^2 - 3x + 2) = 6(x - 1)(x - 2) = 0 \\implies x = 1, \\; 2",
          rawPlaintext: 'Set f\'(x) = 0: 6(x - 1)(x - 2) = 0, so x = 1 or x = 2',
          podTitle: 'Local extrema',
        },
        {
          id: 'step-3',
          stepNumber: 3,
          title: '이계도함수 f\'\'(x)로 극대·극소 판정',
          content: '두 번 미분한 $f\'\'(x) = 12x - 18$에 각 임계점을 대입해 볼록성을 확인합니다.',
          mathLatex: "f''(1) = -6 < 0 \\; (\\text{극대}), \\qquad f''(2) = +6 > 0 \\; (\\text{극소})",
          rawPlaintext: 'Second derivative test: f\'\'(x) = 12x - 18. f\'\'(1) = -6 < 0 (local maximum), f\'\'(2) = 6 > 0 (local minimum).',
          podTitle: 'Local extrema',
        },
        {
          id: 'step-4',
          stepNumber: 4,
          title: '원래 함수 f(x)에 대입해 극값 계산',
          content: '$x = 1$과 $x = 2$를 원래 함수 $f(x)$에 대입해 함숫값을 구합니다.',
          mathLatex: 'f(1) = 2 - 9 + 12 - 5 = 0, \\qquad f(2) = 16 - 36 + 24 - 5 = -1',
          rawPlaintext: 'Evaluate f(1) = 0 and f(2) = -1.',
          podTitle: 'Local extrema',
        },
      ],
      plots: [],
      otherPods: [
        {
          id: 'InflectionPoint',
          title: 'Inflection point',
          subpods: [{ title: '', plaintext: 'x = 3/2, f(3/2) = -1/2' }],
        },
      ],
    },
    stepExplanations: {
      'step-1': `### 이 단계의 핵심
미분가능한 함수의 극대·극소는 **접선의 기울기가 0이 되는 지점**에서 발생하므로 먼저 $f'(x)$를 구합니다.

### 생략된 중간 전개
- $(2x^3)' = 6x^2$
- $(-9x^2)' = -18x$
- $(12x)' = 12$
- $(-5)' = 0$
따라서 $f'(x) = 6x^2 - 18x + 12$입니다.`,
      'step-2': `### 이 단계의 핵심
이차방정식 $6x^2 - 18x + 12 = 0$에서 계수 $6$을 먼저 묶어내면 암산으로 인수분해할 수 있습니다.

### 생략된 중간 전개
$$6(x^2 - 3x + 2) = 0$$
곱이 $2$, 합이 $-3$인 두 수는 $-1$과 $-2$이므로 $6(x-1)(x-2)=0$이 되어 임계점은 $x=1$, $x=2$입니다.`,
      'step-3': `### 이 단계의 핵심
$f'(x) = 0$이라고 해서 무조건 극값인 것은 아니므로(변곡점일 수도 있음), 극대인지 극소인지 반드시 판정해야 합니다.

### 사용된 공식 · 개념 (이계도함수 판정법)
- $f''(c) < 0$: 위로 볼록($\\cap$ 모양) → **극댓값**
- $f''(c) > 0$: 아래로 볼록($\\cup$ 모양) → **극솟값**

### 도서관 체크포인트 (실수 주의)
부호를 반대로 외우기 쉽습니다! $y = -x^2$를 떠올리면 $y'' = -2 < 0$일 때 꼭짓점이 **극대**라는 것을 직관적으로 기억할 수 있습니다.`,
      'step-4': `### 이 단계의 핵심
"극댓값/극솟값"은 $x$좌표가 아니라 **함숫값 $y = f(x)$**를 뜻합니다.

### 생략된 중간 전개
- $f(1) = 2(1)^3 - 9(1)^2 + 12(1) - 5 = 2 - 9 + 12 - 5 = 0$
- $f(2) = 2(8) - 9(4) + 12(2) - 5 = 16 - 36 + 24 - 5 = -1$

### 도서관 체크포인트 (실수 주의)
시험에서 "$x=1$에서 극대"라고만 적지 말고, 반드시 원래 식 $f(x)$에 대입한 **함숫값 $0$과 $-1$**을 답으로 적으세요. ($f'(x)$나 $f''(x)$에 대입하면 안 됩니다!)`,
      'final-answer': `### 최종 정답 요약
- **극댓값**: $x = 1$일 때 $f(1) = 0$
- **극솟값**: $x = 2$일 때 $f(2) = -1$
참고로 두 점의 중점인 $x = \\frac{3}{2}$가 이 삼차함수의 대칭점(변곡점)입니다.`,
    },
  },
];

export function getDemoProblemById(id: string): DemoProblem | undefined {
  return DEMO_PROBLEMS.find((item) => item.id === id);
}

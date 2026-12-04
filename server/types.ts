export type ThinkingLevelOption = 'LOW' | 'MEDIUM' | 'HIGH';

export interface SolutionStep {
  id: string;
  stepNumber: number;
  title: string;
  content: string;
  mathLatex?: string;
  rawPlaintext: string;
  imageUrl?: string;
  imageAlt?: string;
  podTitle?: string;
  isSummaryFallback?: boolean;
}

export interface WolframPlot {
  title: string;
  imageUrl: string;
  alt: string;
}

export interface WolframPodSummary {
  id: string;
  title: string;
  subpods: Array<{
    title: string;
    plaintext: string;
    imageUrl?: string;
  }>;
}

export interface WolframSolveResult {
  success: boolean;
  query: string;
  inputInterpretation?: string;
  finalAnswer?: string;
  finalAnswerLatex?: string;
  stepByStepAvailable: boolean;
  steps: SolutionStep[];
  plots: WolframPlot[];
  otherPods: WolframPodSummary[];
  didYouMean?: string[];
  error?: string;
  isDemo?: boolean;
  demoId?: string;
}

export interface RecognizeRequest {
  imageBase64: string;
  mimeType: string;
}

export interface RecognizeResponse {
  problemText: string;
  problemLatex: string;
  wolframQuery: string;
  subject: string;
  note?: string;
  isDemo?: boolean;
}

export interface WolframQueryRequest {
  query: string;
  demoId?: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ExplainStepRequest {
  problemText: string;
  problemLatex?: string;
  wolframQuery: string;
  finalAnswer?: string;
  steps: SolutionStep[];
  targetStep: SolutionStep;
  followUpQuestion?: string;
  history?: ChatTurn[];
  thinkingLevel?: ThinkingLevelOption;
  demoId?: string;
}

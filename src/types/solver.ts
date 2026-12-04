export type ThemeMode = 'dark' | 'light';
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

export interface RecognizeResponse {
  problemText: string;
  problemLatex: string;
  wolframQuery: string;
  subject: string;
  note?: string;
  isDemo?: boolean;
}

export interface DemoItem {
  id: string;
  label: string;
  shortFormula: string;
  subject: string;
  recognition: RecognizeResponse;
}

export interface HealthStatus {
  ok: boolean;
  hasWolframKey: boolean;
  hasGeminiKey: boolean;
  hydrogenModel: string;
  demos: DemoItem[];
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface StepConversation {
  initialExplanation: string;
  followUps: ChatTurn[];
  usedDemo?: boolean;
}

export interface ApiSettings {
  wolframAppId: string;
  geminiApiKey: string;
  thinkingLevel: ThinkingLevelOption;
}

export interface HistoryEntry {
  id: string;
  createdAt: number;
  recognition: RecognizeResponse;
  wolfram: WolframSolveResult;
  croppedImage?: string;
}

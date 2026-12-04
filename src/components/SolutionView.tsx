import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Image as ImageIcon,
  Layers,
  RefreshCw,
} from 'lucide-react';
import type {
  RecognizeResponse,
  SolutionStep,
  WolframSolveResult,
} from '../types/solver.ts';
import { MathFormula, MathMarkdown } from './MathMarkdown.tsx';

interface SolutionViewProps {
  recognition: RecognizeResponse;
  wolfram: WolframSolveResult;
  croppedImage?: string;
  selectedStepId: string | null;
  explainedStepIds: Set<string>;
  onSelectStep: (step: SolutionStep) => void;
  onRerunWolfram: (newQuery: string) => void;
  onBackToCamera: () => void;
  isRerunning: boolean;
}

export const SolutionView: React.FC<SolutionViewProps> = ({
  recognition,
  wolfram,
  croppedImage,
  selectedStepId,
  explainedStepIds,
  onSelectStep,
  onRerunWolfram,
  onBackToCamera,
  isRerunning,
}) => {
  const [queryInput, setQueryInput] = useState(wolfram.query);
  const [showOtherPods, setShowOtherPods] = useState(false);
  const [showRawImages, setShowRawImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setQueryInput(wolfram.query);
  }, [wolfram.query]);

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim() || isRerunning) return;
    onRerunWolfram(queryInput.trim());
  };

  const finalAnswerStep: SolutionStep = {
    id: 'final-answer',
    stepNumber: wolfram.steps.length + 1,
    title: '최종 정답 검산 및 해석',
    content: 'Wolfram Alpha가 도출한 최종 결과입니다. 검산 방법과 핵심 의미를 확인합니다.',
    mathLatex: wolfram.finalAnswerLatex || wolfram.finalAnswer || '',
    rawPlaintext: wolfram.finalAnswer || '',
    podTitle: 'Final Result',
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToCamera}
          className="pressable hover-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>새 문제 찍기</span>
        </button>

        <div className="flex items-center gap-2">
          {wolfram.isDemo && (
            <span className="rounded-full border border-[var(--accent-hydrogen)]/30 bg-[var(--accent-hydrogen-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-hydrogen)]">
              도서관 체험 데모
            </span>
          )}
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
            {recognition.subject}
          </span>
        </div>
      </div>

      {/* Problem Summary & Editable Wolfram Query Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {croppedImage && (
            <div className="img-frame shrink-0 overflow-hidden rounded-xl bg-[#0b0d0e] sm:w-44">
              <img
                src={croppedImage}
                alt="크롭된 문제 이미지"
                className="max-h-36 w-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Compass className="h-3.5 w-3.5 text-[var(--accent-wolfram)]" aria-hidden="true" />
              <span>인식된 문제</span>
            </div>
            <p className="text-pretty text-sm text-[var(--text-primary)]">
              {recognition.problemText}
            </p>
            {recognition.problemLatex && (
              <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]">
                <MathFormula latex={recognition.problemLatex} displayMode />
              </div>
            )}
            {recognition.note && (
              <p className="text-pretty text-xs text-[var(--text-secondary)]">
                {recognition.note}
              </p>
            )}
          </div>
        </div>

        {/* Editable Wolfram Alpha Query Bar */}
        <form
          onSubmit={handleQuerySubmit}
          className="mt-3.5 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-center"
        >
          <label
            htmlFor="wolfram-query-edit"
            className="shrink-0 text-xs font-medium text-[var(--text-secondary)]"
          >
            Wolfram 쿼리
          </label>
          <input
            id="wolfram-query-edit"
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            className="font-mono-code min-h-[42px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs sm:text-sm text-[var(--text-primary)] focus:border-[var(--accent-wolfram)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isRerunning || !queryInput.trim()}
            className="pressable inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRerunning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>다시 계산</span>
          </button>
        </form>
      </div>

      {/* Wolfram Error or DidYouMean */}
      {!wolfram.success && (
        <div className="rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] p-4">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
            <div className="space-y-2 text-sm">
              <p className="font-medium text-[var(--text-primary)]">
                {wolfram.error || 'Wolfram Alpha에서 결과를 받지 못했습니다.'}
              </p>
              {wolfram.didYouMean && wolfram.didYouMean.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[var(--text-secondary)]">추천 쿼리:</span>
                  {wolfram.didYouMean.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => onRerunWolfram(suggestion)}
                      className="pressable min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--accent-wolfram)]"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Final Answer Highlight Card (Touchable for Hydrogen verification) */}
      {wolfram.success && (wolfram.finalAnswerLatex || wolfram.finalAnswer) && (
        <button
          type="button"
          onClick={() => onSelectStep(finalAnswerStep)}
          className={`step-card w-full rounded-2xl border p-4 text-left shadow-[var(--shadow-card)] ${
            selectedStepId === 'final-answer'
              ? 'border-[var(--accent-hydrogen)] bg-[var(--accent-hydrogen-soft)]'
              : 'border-[var(--accent-wolfram)]/40 bg-[var(--bg-surface)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-wolfram)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Wolfram Alpha 최종 정답</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-hydrogen)]">
              <span>터치해 검산 해설 보기</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5 overflow-x-auto text-base font-medium text-[var(--text-primary)]">
            {wolfram.finalAnswerLatex ? (
              <MathFormula latex={wolfram.finalAnswerLatex} displayMode />
            ) : (
              <code className="font-mono-code text-sm">{wolfram.finalAnswer}</code>
            )}
          </div>
        </button>
      )}

      {/* Wolfram Step-by-Step Touchable Cards */}
      {wolfram.success && wolfram.steps.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--accent-hydrogen)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                단계별 해설 ({wolfram.steps.length}단계)
              </h2>
            </div>
            <span className="text-xs text-[var(--text-secondary)]">
              이해 안 되는 단계를 터치하면 Hydrogen이 자세히 풀어서 설명합니다
            </span>
          </div>

          {!wolfram.stepByStepAvailable && (
            <div className="rounded-xl border border-[var(--accent-hydrogen)]/30 bg-[var(--accent-hydrogen-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
              현재 Wolfram AppID에 Step-by-step Pro 권한이 없어 결과 블록을 대신 표시합니다. 아래 결과 카드를 터치하면 Hydrogen이 중간 풀이 과정을 단계별로 채워 설명해 드립니다.
            </div>
          )}

          <div className="space-y-2.5">
            {wolfram.steps.map((step, index) => {
              const isSelected = selectedStepId === step.id;
              const isExplained = explainedStepIds.has(step.id);
              const staggerDelay = Math.min(index * 40, 200);
              const showingImage = Boolean(showRawImages[step.id]);

              return (
                <div
                  key={step.id}
                  style={{ animationDelay: `${staggerDelay}ms` }}
                  className={`step-enter step-card rounded-2xl border transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-hydrogen)] bg-[var(--bg-surface)] ring-1 ring-[var(--accent-hydrogen)]/40'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectStep(step)}
                    className="flex w-full items-start gap-3 p-3.5 sm:p-4 text-left"
                    aria-pressed={isSelected}
                  >
                    <span
                      className={`tabular-nums mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isSelected
                          ? 'bg-[var(--accent-hydrogen)] text-[#111315]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {String(step.stepNumber).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-balance text-sm font-semibold text-[var(--text-primary)]">
                          {step.title}
                        </h3>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {isExplained && (
                            <span
                              className="h-2 w-2 rounded-full bg-[var(--accent-wolfram)]"
                              title="Hydrogen 세부 해설 확인됨"
                            />
                          )}
                          <span className="text-[11px] font-medium text-[var(--accent-hydrogen)]">
                            세부 설명
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 transition-transform duration-150 ${
                              isSelected
                                ? 'translate-x-0.5 text-[var(--accent-hydrogen)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="text-sm text-[var(--text-secondary)]">
                        <MathMarkdown content={step.content} />
                      </div>

                      {step.mathLatex && (
                        <div className="mt-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]">
                          <MathFormula latex={step.mathLatex} displayMode />
                        </div>
                      )}
                    </div>
                  </button>

                  {step.imageUrl && (
                    <div className="border-t border-[var(--border-subtle)] px-4 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setShowRawImages((prev) => ({
                            ...prev,
                            [step.id]: !prev[step.id],
                          }))
                        }
                        className="pressable inline-flex min-h-[44px] items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{showingImage ? 'Wolfram 원본 이미지 숨기기' : 'Wolfram 원본 수식 이미지 보기'}</span>
                      </button>
                      {showingImage && (
                        <div className="img-frame mt-2 overflow-x-auto rounded-lg bg-white p-2">
                          <img src={step.imageUrl} alt={step.imageAlt || step.title} className="max-w-full" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Plots & Other Pods */}
      {wolfram.success && wolfram.plots.length > 0 && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">그래프 시각화</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {wolfram.plots.map((plot, idx) => (
              <div key={idx} className="space-y-1.5">
                <p className="text-xs font-medium text-[var(--text-secondary)]">{plot.title}</p>
                <div className="img-frame overflow-hidden rounded-xl bg-white p-2">
                  <img src={plot.imageUrl} alt={plot.alt} className="mx-auto max-h-56 object-contain" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {wolfram.success && wolfram.otherPods.length > 0 && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowOtherPods((v) => !v)}
            className="hover-surface flex min-h-[48px] w-full items-center justify-between px-4 text-left text-sm font-medium text-[var(--text-primary)]"
          >
            <span>추가 Wolfram 분석 ({wolfram.otherPods.length}개 항목)</span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--text-secondary)] transition-transform duration-150 ${
                showOtherPods ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
          {showOtherPods && (
            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
              {wolfram.otherPods.map((pod) => (
                <div key={pod.id} className="p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    {pod.title}
                  </h4>
                  {pod.subpods.map((sub, i) => (
                    <div key={i} className="space-y-1.5">
                      {sub.plaintext && (
                        <code className="font-mono-code block overflow-x-auto rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]">
                          {sub.plaintext}
                        </code>
                      )}
                      {sub.imageUrl && (
                        <div className="img-frame inline-block rounded-lg bg-white p-2">
                          <img src={sub.imageUrl} alt={sub.title || pod.title} className="max-w-full" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

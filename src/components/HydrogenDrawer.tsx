import React, { useEffect, useRef, useState } from 'react';
import { Atom, RotateCcw, Send, X } from 'lucide-react';
import type {
  SolutionStep,
  StepConversation,
  ThinkingLevelOption,
} from '../types/solver.ts';
import { MathFormula, MathMarkdown } from './MathMarkdown.tsx';

interface HydrogenDrawerProps {
  step: SolutionStep | null;
  conversation: StepConversation | undefined;
  isStreaming: boolean;
  error: string | null;
  thinkingLevel: ThinkingLevelOption;
  onChangeThinkingLevel: (level: ThinkingLevelOption) => void;
  onClose: () => void;
  onRegenerate: () => void;
  onAskFollowUp: (question: string) => void;
}

const QUICK_CHIPS = [
  '더 쉽게 설명해줘',
  '사용된 공식 정리',
  '생략된 계산 전개',
  '유사 연습문제',
];

export const HydrogenDrawer: React.FC<HydrogenDrawerProps> = ({
  step,
  conversation,
  isStreaming,
  error,
  thinkingLevel,
  onChangeThinkingLevel,
  onClose,
  onRegenerate,
  onAskFollowUp,
}) => {
  const [followUpInput, setFollowUpInput] = useState('');
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragMeta = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    startTime: number;
  }>({
    active: false,
    pointerId: null,
    startY: 0,
    startTime: 0,
  });

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDragY(0);
    setIsDragging(false);
  }, [step?.id]);

  // Escape key closes drawer cleanly (no animation delay per emil-design-eng)
  useEffect(() => {
    if (!step) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, onClose]);

  useEffect(() => {
    if (isStreaming && scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = scrollBodyRef.current.scrollHeight;
    }
  }, [conversation?.initialExplanation, conversation?.followUps, isStreaming]);

  if (!step) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragMeta.current.active) return; // Multi-touch protection
    e.currentTarget.setPointerCapture(e.pointerId);
    dragMeta.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: performance.now(),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMeta.current.active || dragMeta.current.pointerId !== e.pointerId) return;
    const rawDelta = e.clientY - dragMeta.current.startY;
    // Boundary damping when pulling upward past natural top
    const nextY = rawDelta < 0 ? rawDelta * 0.18 : rawDelta;
    setDragY(nextY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMeta.current.active || dragMeta.current.pointerId !== e.pointerId) return;
    const elapsed = Math.max(1, performance.now() - dragMeta.current.startTime);
    const delta = e.clientY - dragMeta.current.startY;
    const velocity = delta / elapsed; // px per ms

    dragMeta.current.active = false;
    dragMeta.current.pointerId = null;
    setIsDragging(false);

    if (delta > 110 || velocity > 0.55) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || isStreaming) return;
    setFollowUpInput('');
    onAskFollowUp(q);
  };

  return (
    <>
      {/* Mobile Bottom Sheet Scrim (< 1024px) */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-[var(--bg-scrim)] backdrop-blur-[2px] lg:hidden"
        aria-hidden="true"
      />

      {/* Responsive Container: Mobile Bottom Sheet / Desktop Sticky Side Panel */}
      <aside
        aria-label="Hydrogen 세부 해설 패널"
        className="sheet-enter lg:drawer-enter fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] flex-col rounded-t-3xl border-t border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-sheet)] lg:sticky lg:top-20 lg:inset-auto lg:z-20 lg:h-[calc(100dvh-6.5rem)] lg:max-h-[calc(100dvh-6.5rem)] lg:rounded-2xl lg:border lg:shadow-[var(--shadow-card)]"
        style={{
          transform: dragY !== 0 ? `translateY(${dragY}px)` : undefined,
          transition: isDragging
            ? 'none'
            : 'transform 240ms var(--ease-drawer)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* Mobile Drag Handle Zone */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="flex cursor-grab items-center justify-center pt-3 pb-1.5 active:cursor-grabbing lg:hidden"
          style={{ touchAction: 'none' }}
          aria-label="아래로 드래그하여 닫기"
        >
          <span className="h-1.5 w-11 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-hydrogen-soft)] text-[var(--accent-hydrogen)]">
              <Atom className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Hydrogen 세부 해설
                </span>
                {conversation?.usedDemo && (
                  <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                    Demo
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                Gemini 4 Hydrogen · Step {String(step.stepNumber).padStart(2, '0')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Thinking level pill */}
            <div
              className="hidden sm:flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5"
              role="group"
              aria-label="Hydrogen 추론 깊이"
            >
              {(['LOW', 'MEDIUM', 'HIGH'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => onChangeThinkingLevel(lvl)}
                  className={`min-h-[32px] rounded-lg px-2 text-[11px] font-medium transition-colors ${
                    thinkingLevel === lvl
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-hydrogen)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRegenerate}
              disabled={isStreaming}
              className="pressable hover-surface flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
              aria-label="세부 해설 다시 생성"
              title="다시 생성"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="pressable hover-surface flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Hydrogen 해설 닫기"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollBodyRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
        >
          {/* Selected Step Preview (concentric radius: 16px panel -> 12px card) */}
          <div className="rounded-xl border border-[var(--accent-hydrogen)]/30 bg-[var(--bg-elevated)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--accent-hydrogen)]">
                선택한 단계: {step.title}
              </span>
            </div>
            {step.mathLatex && (
              <div className="mt-1.5 overflow-x-auto text-sm text-[var(--text-primary)]">
                <MathFormula latex={step.mathLatex} displayMode />
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] p-3 text-sm text-[var(--text-primary)]">
              {error}
            </div>
          )}

          {/* Initial Hydrogen Stream */}
          <div className="space-y-3">
            <MathMarkdown
              content={conversation?.initialExplanation || ''}
              isStreaming={isStreaming && (conversation?.followUps.length ?? 0) === 0}
            />
          </div>

          {/* Follow-up Thread */}
          {conversation && conversation.followUps.length > 0 && (
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              {conversation.followUps.map((turn, idx) => {
                const isLastAssistant =
                  turn.role === 'assistant' &&
                  idx === conversation.followUps.length - 1;
                return turn.role === 'user' ? (
                  <div key={idx} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)]">
                      {turn.text}
                    </div>
                  </div>
                ) : (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
                  >
                    <MathMarkdown
                      content={turn.text}
                      isStreaming={isStreaming && isLastAssistant}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Question Chips + Follow-up Form */}
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isStreaming}
                onClick={() => onAskFollowUp(chip)}
                className="pressable hover-surface min-h-[44px] shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleFollowUpSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              disabled={isStreaming}
              placeholder="이 단계에서 헷갈리는 부분을 질문하세요..."
              className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-hydrogen)] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!followUpInput.trim() || isStreaming}
              className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-hydrogen)] text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Hydrogen에게 후속 질문 보내기"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
};

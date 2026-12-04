import React, { useEffect } from 'react';
import { Clock, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types/solver.ts';
import { MathFormula } from './MathMarkdown.tsx';

interface HistorySheetProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onSelectEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export const HistorySheet: React.FC<HistorySheetProps> = ({
  open,
  entries,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[var(--bg-scrim)] backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="최근 풀이 기록"
        className="drawer-enter relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--accent-wolfram)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              최근 풀이 기록
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="pressable hover-surface min-h-[44px] rounded-xl px-3 text-xs font-medium text-[var(--danger)]"
              >
                전체 삭제
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="pressable hover-surface flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)]"
              aria-label="기록 닫기"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {entries.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center text-center text-sm text-[var(--text-secondary)]">
              <p>아직 저장된 풀이가 없습니다.</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                문제를 풀면 도서관 복습을 위해 자동으로 여기에 저장됩니다.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="step-card flex items-start gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectEntry(entry);
                    onClose();
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                    <span>{entry.recognition.subject}</span>
                    <span className="tabular-nums">
                      {new Date(entry.createdAt).toLocaleTimeString('ko-KR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5 overflow-x-auto text-sm font-medium text-[var(--text-primary)]">
                    <MathFormula
                      latex={entry.recognition.problemLatex || entry.wolfram.query}
                    />
                  </div>
                  <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                    {entry.recognition.problemText}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  className="pressable hover-surface flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)]"
                  aria-label="이 기록 삭제"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

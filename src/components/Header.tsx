import React from 'react';
import { History, Moon, Settings, Sun, VolumeX } from 'lucide-react';
import type { ThemeMode } from '../types/solver.ts';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  historyCount: number;
  hasKeysConfigured: boolean;
  onResetHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  onOpenHistory,
  onOpenSettings,
  historyCount,
  hasKeysConfigured,
  onResetHome,
}) => {
  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          className="pressable flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-wolfram)]"
          aria-label="QuietSolve 홈으로 돌아가기"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M14 22V14H22M42 14H50V22M50 42V50H42M22 50H14V42"
                stroke="var(--accent-wolfram)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M24 25L32 20L40 25V37L32 42L24 37V25Z"
                stroke="var(--accent-hydrogen)"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              QuietSolve
            </span>
            <span className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Wolfram × Hydrogen
            </span>
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--accent-wolfram)]"
            title="오디오 트랙을 사용하지 않는 0dB 무음 캡처 모드"
          >
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            <span>도서관 무음 0dB</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="pressable hover-surface flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-wolfram)]"
            aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
            title={theme === 'dark' ? '라이트 모드' : '저눈부심 다크 모드'}
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="pressable hover-surface relative flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-wolfram)]"
            aria-label="최근 풀이 기록 열기"
            title="최근 풀이 기록"
          >
            <History className="h-[18px] w-[18px]" aria-hidden="true" />
            {historyCount > 0 && (
              <span className="tabular-nums absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-wolfram)] px-1 text-[10px] font-bold text-[#111315]">
                {historyCount > 9 ? '9+' : historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="pressable hover-surface relative flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-wolfram)]"
            aria-label="API 키 및 환경 설정 열기"
            title="API 설정"
          >
            <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
            {!hasKeysConfigured && (
              <span
                className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--accent-hydrogen)]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

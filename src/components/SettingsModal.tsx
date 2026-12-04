import React, { useEffect, useState } from 'react';
import { Check, KeyRound, Shield, Smartphone, X } from 'lucide-react';
import type { ApiSettings, HealthStatus, ThinkingLevelOption } from '../types/solver.ts';

interface SettingsModalProps {
  open: boolean;
  settings: ApiSettings;
  health: HealthStatus | null;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  health,
  onSave,
  onClose,
}) => {
  const [wolframAppId, setWolframAppId] = useState(settings.wolframAppId);
  const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevelOption>(
    settings.thinkingLevel,
  );

  useEffect(() => {
    if (open) {
      setWolframAppId(settings.wolframAppId);
      setGeminiApiKey(settings.geminiApiKey);
      setThinkingLevel(settings.thinkingLevel);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      wolframAppId: wolframAppId.trim(),
      geminiApiKey: geminiApiKey.trim(),
      thinkingLevel,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[var(--bg-scrim)] backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="API 및 도서관 설정"
        className="modal-enter relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--accent-wolfram)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              API 키 및 Hydrogen 설정
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pressable hover-surface flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)]"
            aria-label="설정 닫기"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[78dvh] overflow-y-auto p-5 space-y-4">
          {/* Server Environment Status */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Shield className="h-3.5 w-3.5 text-[var(--accent-wolfram)]" aria-hidden="true" />
              <span>서버 환경 변수 연결 상태</span>
            </div>
            <div className="flex flex-wrap gap-3 text-[var(--text-secondary)]">
              <span>
                Wolfram AppID:{' '}
                <strong className={health?.hasWolframKey ? 'text-[var(--accent-wolfram)]' : 'text-[var(--text-muted)]'}>
                  {health?.hasWolframKey ? '.env 연결됨' : '미설정'}
                </strong>
              </span>
              <span>
                Gemini Key:{' '}
                <strong className={health?.hasGeminiKey ? 'text-[var(--accent-wolfram)]' : 'text-[var(--text-muted)]'}>
                  {health?.hasGeminiKey ? '.env 연결됨' : '미설정'}
                </strong>
              </span>
              <span>
                모델: <code className="font-mono-code">{health?.hydrogenModel || 'gemini-4-hydrogen'}</code>
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-wolfram-id"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Wolfram Alpha AppID (선택 — 서버 .env 덮어쓰기)
            </label>
            <input
              id="setting-wolfram-id"
              type="password"
              value={wolframAppId}
              onChange={(e) => setWolframAppId(e.target.value)}
              placeholder="예: XXXXXX-XXXXXXXXXX"
              autoComplete="off"
              className="font-mono-code min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-wolfram)] focus:outline-none"
            />
            <p className="text-xs text-[var(--text-secondary)]">
              단계별 해설(Step-by-step)은 Pro 권한이 포함된 Wolfram Full Results AppID에서 제공되며, 일반 AppID에서도 결과 블록 터치 시 Hydrogen이 중간 과정을 보완합니다.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-gemini-key"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Gemini API Key (선택 — gemini-4-hydrogen)
            </label>
            <input
              id="setting-gemini-key"
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              className="font-mono-code min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-hydrogen)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[var(--text-primary)]">
              Hydrogen 기본 추론 깊이 (Thinking Level)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'LOW' as const, label: 'LOW', desc: '빠른 핵심 요약' },
                  { id: 'MEDIUM' as const, label: 'MEDIUM', desc: '균형 잡힌 풀이' },
                  { id: 'HIGH' as const, label: 'HIGH', desc: '깊은 수학 전개' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThinkingLevel(opt.id)}
                  className={`pressable flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left ${
                    thinkingLevel === opt.id
                      ? 'border-[var(--accent-hydrogen)] bg-[var(--accent-hydrogen-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <span className="text-[11px] opacity-80">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-xs text-[var(--text-secondary)] space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <Smartphone className="h-3.5 w-3.5 text-[var(--accent-wolfram)]" aria-hidden="true" />
              <span>도서관 스마트폰 무음 카메라 팁</span>
            </div>
            <p className="text-pretty leading-relaxed">
              모바일 브라우저에서 카메라를 열려면 <code className="font-mono-code">npm run dev:https</code>로 실행한 HTTPS 주소로 접속한 뒤 홈 화면에 추가(PWA)하세요. 기본 OS 카메라 앱과 달리 오디오 트랙 없이 프레임을 직접 캡처하므로 촬영음이 나지 않습니다.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="pressable hover-surface min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm font-medium text-[var(--text-secondary)]"
            >
              취소
            </button>
            <button
              type="submit"
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-wolfram)] px-5 text-sm font-semibold text-[#111315]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>저장</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

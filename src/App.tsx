import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Header } from './components/Header.tsx';
import { HistorySheet } from './components/HistorySheet.tsx';
import { HydrogenDrawer } from './components/HydrogenDrawer.tsx';
import { ImageCropper } from './components/ImageCropper.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { SilentCamera } from './components/SilentCamera.tsx';
import { SolutionView } from './components/SolutionView.tsx';
import {
  fetchHealth,
  recognizeProblem,
  solveWithWolfram,
  streamExplainStep,
} from './lib/api.ts';
import {
  loadApiSettings,
  loadHistory,
  loadTheme,
  saveApiSettings,
  saveHistory,
  saveTheme,
} from './lib/storage.ts';
import type {
  ApiSettings,
  DemoItem,
  HealthStatus,
  HistoryEntry,
  RecognizeResponse,
  SolutionStep,
  StepConversation,
  ThemeMode,
  ThinkingLevelOption,
  WolframSolveResult,
} from './types/solver.ts';

type Stage = 'capture' | 'crop' | 'solution';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [settings, setSettings] = useState<ApiSettings>(() => loadApiSettings());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [stage, setStage] = useState<Stage>('capture');
  const [rawImageUrl, setRawImageUrl] = useState<string>('');
  const [croppedImageUrl, setCroppedImageUrl] = useState<string | undefined>(undefined);
  const [recognition, setRecognition] = useState<RecognizeResponse | null>(null);
  const [wolfram, setWolfram] = useState<WolframSolveResult | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Hydrogen Step Explanation State
  const [selectedStep, setSelectedStep] = useState<SolutionStep | null>(null);
  const [stepConversations, setStepConversations] = useState<
    Record<string, StepConversation>
  >({});
  const [isStreamingExplain, setIsStreamingExplain] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const explainAbortRef = useRef<AbortController | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    fetchHealth()
      .then((h) => setHealth(h))
      .catch(() => {});
  }, []);

  const hasKeysConfigured = Boolean(
    (health?.hasWolframKey || settings.wolframAppId) &&
      (health?.hasGeminiKey || settings.geminiApiKey),
  );

  const pushHistory = useCallback(
    (rec: RecognizeResponse, wf: WolframSolveResult, cropped?: string) => {
      if (!wf.success) return;
      const nextEntry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        recognition: rec,
        wolfram: wf,
        croppedImage: cropped,
      };
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.wolfram.query !== wf.query);
        const updated = [nextEntry, ...filtered].slice(0, 15);
        saveHistory(updated);
        return updated;
      });
    },
    [],
  );

  const resetToCapture = () => {
    explainAbortRef.current?.abort();
    setStage('capture');
    setRawImageUrl('');
    setCroppedImageUrl(undefined);
    setRecognition(null);
    setWolfram(null);
    setSelectedStep(null);
    setStepConversations({});
    setGlobalError(null);
  };

  const handleImageCaptured = (dataUrl: string) => {
    setGlobalError(null);
    setRawImageUrl(dataUrl);
    setStage('crop');
  };

  const handleConfirmCrop = async (croppedDataUrl: string, mimeType: string) => {
    setGlobalError(null);
    setIsBusy(true);
    setBusyLabel('Hydrogen이 사진 속 수식을 읽는 중입니다...');
    setCroppedImageUrl(croppedDataUrl);

    try {
      const rec = await recognizeProblem(croppedDataUrl, mimeType, settings);
      setRecognition(rec);
      setBusyLabel('Wolfram Alpha에서 단계별 풀이를 계산 중입니다...');
      const wf = await solveWithWolfram({ query: rec.wolframQuery }, settings);
      setWolfram(wf);
      setSelectedStep(null);
      setStepConversations({});
      setStage('solution');
      pushHistory(rec, wf, croppedDataUrl);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '문제 처리 중 오류가 발생했습니다.';
      setGlobalError(msg);
      if (msg.includes('GEMINI_API_KEY') || msg.includes('WOLFRAM_APP_ID')) {
        setSettingsOpen(true);
      }
    } finally {
      setIsBusy(false);
      setBusyLabel('');
    }
  };

  const handleDirectSolveText = async (query: string) => {
    setGlobalError(null);
    setIsBusy(true);
    setBusyLabel('Wolfram Alpha에서 단계별 풀이를 계산 중입니다...');

    const rec: RecognizeResponse = {
      problemText: query,
      problemLatex: '',
      wolframQuery: query,
      subject: '직접 입력 수식',
    };

    try {
      const wf = await solveWithWolfram({ query }, settings);
      setCroppedImageUrl(undefined);
      setRecognition(rec);
      setWolfram(wf);
      setSelectedStep(null);
      setStepConversations({});
      setStage('solution');
      pushHistory(rec, wf);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Wolfram Alpha 풀이 요청에 실패했습니다.';
      setGlobalError(msg);
      if (msg.includes('WOLFRAM_APP_ID')) {
        setSettingsOpen(true);
      }
    } finally {
      setIsBusy(false);
      setBusyLabel('');
    }
  };

  const handleSelectDemo = async (demo: DemoItem) => {
    setGlobalError(null);
    setIsBusy(true);
    setBusyLabel('도서관 체험 예제를 불러오는 중입니다...');
    try {
      const wf = await solveWithWolfram(
        { query: demo.recognition.wolframQuery, demoId: demo.id },
        settings,
      );
      setCroppedImageUrl(undefined);
      setRecognition(demo.recognition);
      setWolfram(wf);
      setSelectedStep(null);
      setStepConversations({});
      setStage('solution');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : '데모 문제를 불러오지 못했습니다.',
      );
    } finally {
      setIsBusy(false);
      setBusyLabel('');
    }
  };

  const handleRerunWolfram = async (newQuery: string) => {
    if (!recognition) return;
    setGlobalError(null);
    setIsBusy(true);
    setBusyLabel('수정된 쿼리로 Wolfram Alpha를 다시 조회합니다...');
    try {
      const wf = await solveWithWolfram({ query: newQuery }, settings);
      const updatedRec: RecognizeResponse = {
        ...recognition,
        wolframQuery: newQuery,
      };
      setRecognition(updatedRec);
      setWolfram(wf);
      setSelectedStep(null);
      setStepConversations({});
      pushHistory(updatedRec, wf, croppedImageUrl);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Wolfram Alpha 재계산에 실패했습니다.',
      );
    } finally {
      setIsBusy(false);
      setBusyLabel('');
    }
  };

  const runHydrogenStream = useCallback(
    async (
      targetStep: SolutionStep,
      options: { followUpQuestion?: string; forceRegenerate?: boolean } = {},
    ) => {
      if (!recognition || !wolfram) return;

      explainAbortRef.current?.abort();
      const controller = new AbortController();
      explainAbortRef.current = controller;

      setExplainError(null);
      setIsStreamingExplain(true);

      const existing = stepConversations[targetStep.id];

      if (options.followUpQuestion) {
        const question = options.followUpQuestion;
        const historyTurns = [
          ...(existing?.initialExplanation
            ? [{ role: 'assistant' as const, text: existing.initialExplanation }]
            : []),
          ...(existing?.followUps ?? []),
        ];

        setStepConversations((prev) => ({
          ...prev,
          [targetStep.id]: {
            initialExplanation: prev[targetStep.id]?.initialExplanation || '',
            usedDemo: prev[targetStep.id]?.usedDemo,
            followUps: [
              ...(prev[targetStep.id]?.followUps ?? []),
              { role: 'user', text: question },
              { role: 'assistant', text: '' },
            ],
          },
        }));

        try {
          await streamExplainStep(
            {
              problemText: recognition.problemText,
              problemLatex: recognition.problemLatex,
              wolframQuery: wolfram.query,
              finalAnswer: wolfram.finalAnswer,
              steps: wolfram.steps,
              targetStep,
              followUpQuestion: question,
              history: historyTurns,
              thinkingLevel: settings.thinkingLevel,
              demoId: wolfram.demoId,
            },
            settings,
            {
              onDelta: (chunk) => {
                setStepConversations((prev) => {
                  const conv = prev[targetStep.id];
                  if (!conv) return prev;
                  const followUps = [...conv.followUps];
                  const lastIdx = followUps.length - 1;
                  if (lastIdx >= 0 && followUps[lastIdx].role === 'assistant') {
                    followUps[lastIdx] = {
                      role: 'assistant',
                      text: followUps[lastIdx].text + chunk,
                    };
                  }
                  return {
                    ...prev,
                    [targetStep.id]: { ...conv, followUps },
                  };
                });
              },
              onDone: (meta) => {
                setStepConversations((prev) => ({
                  ...prev,
                  [targetStep.id]: {
                    ...prev[targetStep.id],
                    usedDemo: meta.usedDemo ?? prev[targetStep.id]?.usedDemo,
                  },
                }));
              },
              onError: (msg) => setExplainError(msg),
            },
            controller.signal,
          );
        } catch (err) {
          if ((err as Error).name !== 'AbortError') {
            setExplainError(
              err instanceof Error ? err.message : '후속 질문 처리 중 오류 발생',
            );
          }
        } finally {
          setIsStreamingExplain(false);
        }
        return;
      }

      // Initial explanation for this step
      if (existing?.initialExplanation && !options.forceRegenerate) {
        setIsStreamingExplain(false);
        return;
      }

      setStepConversations((prev) => ({
        ...prev,
        [targetStep.id]: {
          initialExplanation: '',
          followUps: [],
        },
      }));

      try {
        await streamExplainStep(
          {
            problemText: recognition.problemText,
            problemLatex: recognition.problemLatex,
            wolframQuery: wolfram.query,
            finalAnswer: wolfram.finalAnswer,
            steps: wolfram.steps,
            targetStep,
            thinkingLevel: settings.thinkingLevel,
            demoId: wolfram.demoId,
          },
          settings,
          {
            onDelta: (chunk) => {
              setStepConversations((prev) => ({
                ...prev,
                [targetStep.id]: {
                  initialExplanation:
                    (prev[targetStep.id]?.initialExplanation || '') + chunk,
                  followUps: prev[targetStep.id]?.followUps ?? [],
                  usedDemo: prev[targetStep.id]?.usedDemo,
                },
              }));
            },
            onDone: (meta) => {
              setStepConversations((prev) => ({
                ...prev,
                [targetStep.id]: {
                  ...prev[targetStep.id],
                  usedDemo: meta.usedDemo,
                },
              }));
            },
            onError: (msg) => setExplainError(msg),
          },
          controller.signal,
        );
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setExplainError(
            err instanceof Error ? err.message : 'Hydrogen 해설 요청 실패',
          );
        }
      } finally {
        setIsStreamingExplain(false);
      }
    },
    [recognition, wolfram, stepConversations, settings],
  );

  const handleSelectStep = (step: SolutionStep) => {
    setSelectedStep(step);
    void runHydrogenStream(step);
  };

  const handleChangeThinkingLevel = (lvl: ThinkingLevelOption) => {
    const next = { ...settings, thinkingLevel: lvl };
    setSettings(next);
    saveApiSettings(next);
  };

  const explainedStepIds = useMemo(() => {
    return new Set(
      Object.entries(stepConversations)
        .filter(([, conv]) => conv.initialExplanation.trim().length > 0)
        .map(([id]) => id),
    );
  }, [stepConversations]);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        historyCount={history.length}
        hasKeysConfigured={hasKeysConfigured}
        onResetHome={resetToCapture}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        {globalError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] p-3.5 text-sm text-[var(--text-primary)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" aria-hidden="true" />
            <div className="flex-1 text-pretty">{globalError}</div>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="text-xs font-medium text-[var(--text-secondary)] underline"
            >
              닫기
            </button>
          </div>
        )}

        {isBusy && (
          <div
            aria-live="polite"
            className="mb-4 flex items-center gap-2.5 rounded-2xl border border-[var(--accent-wolfram)]/35 bg-[var(--accent-wolfram-soft)] px-4 py-3 text-sm font-medium text-[var(--text-primary)]"
          >
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-wolfram)]" aria-hidden="true" />
            <span>{busyLabel || '처리 중입니다...'}</span>
          </div>
        )}

        {stage === 'capture' && (
          <SilentCamera
            onImageCaptured={handleImageCaptured}
            onDirectSolveText={handleDirectSolveText}
            onSelectDemo={handleSelectDemo}
            demos={health?.demos ?? []}
            isBusy={isBusy}
          />
        )}

        {stage === 'crop' && rawImageUrl && (
          <ImageCropper
            imageDataUrl={rawImageUrl}
            onCancel={resetToCapture}
            onConfirm={handleConfirmCrop}
            isProcessing={isBusy}
          />
        )}

        {stage === 'solution' && recognition && wolfram && (
          <div
            className={`grid gap-5 ${
              selectedStep ? 'lg:grid-cols-[minmax(0,1fr)_420px]' : 'mx-auto max-w-3xl'
            }`}
          >
            <SolutionView
              recognition={recognition}
              wolfram={wolfram}
              croppedImage={croppedImageUrl}
              selectedStepId={selectedStep?.id ?? null}
              explainedStepIds={explainedStepIds}
              onSelectStep={handleSelectStep}
              onRerunWolfram={handleRerunWolfram}
              onBackToCamera={resetToCapture}
              isRerunning={isBusy}
            />

            {selectedStep && (
              <HydrogenDrawer
                step={selectedStep}
                conversation={stepConversations[selectedStep.id]}
                isStreaming={isStreamingExplain}
                error={explainError}
                thinkingLevel={settings.thinkingLevel}
                onChangeThinkingLevel={handleChangeThinkingLevel}
                onClose={() => {
                  explainAbortRef.current?.abort();
                  setSelectedStep(null);
                }}
                onRegenerate={() =>
                  void runHydrogenStream(selectedStep, { forceRegenerate: true })
                }
                onAskFollowUp={(q) =>
                  void runHydrogenStream(selectedStep, { followUpQuestion: q })
                }
              />
            )}
          </div>
        )}
      </main>

      <HistorySheet
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onSelectEntry={(entry) => {
          setRecognition(entry.recognition);
          setWolfram(entry.wolfram);
          setCroppedImageUrl(entry.croppedImage);
          setSelectedStep(null);
          setStepConversations({});
          setStage('solution');
        }}
        onDeleteEntry={(id) => {
          setHistory((prev) => {
            const next = prev.filter((item) => item.id !== id);
            saveHistory(next);
            return next;
          });
        }}
        onClearAll={() => {
          setHistory([]);
          saveHistory([]);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        health={health}
        onSave={(next) => {
          setSettings(next);
          saveApiSettings(next);
        }}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};

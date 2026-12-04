import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ClipboardPaste,
  ImagePlus,
  Keyboard,
  RefreshCw,
  Send,
  ShieldCheck,
  VolumeX,
} from 'lucide-react';
import type { DemoItem } from '../types/solver.ts';
import { MathFormula } from './MathMarkdown.tsx';

type InputTab = 'camera' | 'upload' | 'text';

interface SilentCameraProps {
  onImageCaptured: (dataUrl: string, mimeType: string) => void;
  onDirectSolveText: (query: string) => void;
  onSelectDemo: (demo: DemoItem) => void;
  demos: DemoItem[];
  isBusy: boolean;
}

export const SilentCamera: React.FC<SilentCameraProps> = ({
  onImageCaptured,
  onDirectSolveText,
  onSelectDemo,
  demos,
  isBusy,
}) => {
  const [activeTab, setActiveTab] = useState<InputTab>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'ready' | 'unavailable'>(
    'starting',
  );
  const [cameraError, setCameraError] = useState<string>('');
  const [isCapturingPulse, setIsCapturingPulse] = useState(false);
  const [manualQuery, setManualQuery] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState('unavailable');
      setCameraError(
        '현재 브라우저 환경에서 카메라 API를 사용할 수 없습니다. 모바일에서는 HTTPS 주소로 접속하거나 사진 업로드 탭을 이용해 주세요.',
      );
      return;
    }

    setCameraState('starting');
    setCameraError('');

    try {
      // Strictly audio: false for 0dB silent library capture via frame grab
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('ready');
    } catch (err) {
      setCameraState('unavailable');
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? '카메라 권한이 거부되었습니다. 브라우저 권한을 허용하거나 사진 업로드/데모 문제를 이용하세요.'
          : '연결된 카메라를 찾지 못했습니다. 사진 업로드, 클립보드 붙여넣기(Ctrl+V), 또는 아래 도서관 데모 문제를 사용해 보세요.';
      setCameraError(msg);
    }
  }, [facingMode, stopStream]);

  useEffect(() => {
    if (activeTab === 'camera') {
      void startCamera();
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [activeTab, startCamera, stopStream]);

  // Support Ctrl+V / Cmd+V screenshot pasting anywhere on home view
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              onImageCaptured(reader.result, file.type || 'image/png');
            }
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onImageCaptured]);

  const handleSilentCapture = () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'ready' || video.videoWidth === 0) return;

    setIsCapturingPulse(true);
    setTimeout(() => setIsCapturingPulse(false), 180);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopStream();
    onImageCaptured(dataUrl, 'image/jpeg');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImageCaptured(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim() || isBusy) return;
    onDirectSolveText(manualQuery.trim());
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      {/* Top quiet library banner + Segmented mode selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-balance text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            소리 없이 찍고, 단계를 눌러 바로 이해하기
          </h1>
          <p className="text-pretty mt-1 text-sm text-[var(--text-secondary)]">
            셔터음 없는 WebRTC 프레임 캡처로 문제를 찍으면 Wolfram이 풀고, 터치한 줄을 Hydrogen이 설명합니다.
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="문제 입력 방식"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
      >
        {[
          { id: 'camera' as const, label: '무음 카메라', icon: Camera },
          { id: 'upload' as const, label: '사진 · 캡처', icon: ImagePlus },
          { id: 'text' as const, label: '수식 입력', icon: Keyboard },
        ].map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(id)}
              className={`pressable flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${
                selected
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Capture Card */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
        {activeTab === 'camera' && (
          <div className="p-3 sm:p-4">
            <div className="img-frame relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0b0d0e]">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`h-full w-full object-cover transition-opacity duration-200 ${
                  cameraState === 'ready' ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Silent indicator pill */}
              <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-[#2DD4BF] backdrop-blur-sm">
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>무음 스트림 · Audio Off</span>
              </div>

              {/* Framing brackets */}
              {cameraState === 'ready' && (
                <div className="pointer-events-none absolute inset-6 sm:inset-10">
                  <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-[#2DD4BF]/80 rounded-tl-md" />
                  <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-[#2DD4BF]/80 rounded-tr-md" />
                  <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#2DD4BF]/80 rounded-bl-md" />
                  <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#2DD4BF]/80 rounded-br-md" />
                </div>
              )}

              {/* Subtle silent border pulse (no jarring white screen flash in library) */}
              {isCapturingPulse && (
                <div
                  className="silent-pulse pointer-events-none absolute inset-0 rounded-xl border-4 border-[var(--accent-wolfram)] bg-[var(--accent-wolfram)]/10"
                  aria-hidden="true"
                />
              )}

              {cameraState === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[#A4A8B0]">
                  <RefreshCw className="h-5 w-5 animate-spin text-[var(--accent-wolfram)]" aria-hidden="true" />
                  <span>무음 카메라 스트림을 여는 중입니다...</span>
                </div>
              )}

              {cameraState === 'unavailable' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-[var(--text-secondary)]">
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-pretty max-w-md text-sm leading-relaxed text-[#D4D4D8]">
                    {cameraError}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-wolfram)] px-4 text-sm font-semibold text-[#111315]"
                    >
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>문제 사진 불러오기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-[#F2F0EB]"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>다시 연결</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Camera Controls Bar */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pressable hover-surface flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
              >
                <ImagePlus className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                <span>앨범</span>
              </button>

              <button
                type="button"
                disabled={cameraState !== 'ready' || isBusy}
                onClick={handleSilentCapture}
                className="pressable flex h-14 min-w-[148px] items-center justify-center gap-2 rounded-full bg-[var(--accent-wolfram)] px-6 text-sm font-semibold text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="촬영음 없이 문제 촬영"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>무음 촬영</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                className="pressable hover-surface flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
                aria-label="전후면 카메라 전환"
              >
                <RefreshCw className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                <span className="hidden sm:inline">전환</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-wolfram)]">
                <ImagePlus className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                문제 사진 선택 또는 스크린샷 붙여넣기
              </h2>
              <p className="text-pretty mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
                태블릿 필기 캡처나 교재 사진을 올리거나, PC에서는{' '}
                <kbd className="font-mono-code rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs">
                  Ctrl + V
                </kbd>
                로 바로 붙여넣을 수 있습니다.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-wolfram)] px-5 text-sm font-semibold text-[#111315]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>이미지 파일 선택</span>
                </button>
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs text-[var(--text-secondary)]">
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>클립보드 붙여넣기 대기 중</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'text' && (
          <form onSubmit={handleTextSubmit} className="p-4 sm:p-6 space-y-4">
            <div>
              <label
                htmlFor="manual-wolfram-input"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Wolfram Alpha 수식 / 영문 쿼리 직접 입력
              </label>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                예: <code className="font-mono-code">integrate x * e^x dx</code>,{' '}
                <code className="font-mono-code">solve 2x^2 - 5x - 3 = 0</code>,{' '}
                <code className="font-mono-code">d/dx (sin(x^2))</code>
              </p>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="manual-wolfram-input"
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="integrate x * e^x dx"
                  className="font-mono-code min-h-[46px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-wolfram)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!manualQuery.trim() || isBusy}
                  className="pressable inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-wolfram)] px-5 text-sm font-semibold text-[#111315] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Wolfram 풀이</span>
                </button>
              </div>
            </div>
          </form>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Silent Guarantee Note + Instant Library Demo Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-wolfram)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              API 키 없이 바로 체험하는 도서관 예제
            </h2>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            터치 즉시 Wolfram + Hydrogen 실행
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {demos.map((demo) => (
            <button
              key={demo.id}
              type="button"
              disabled={isBusy}
              onClick={() => onSelectDemo(demo)}
              className="step-card group flex min-h-[88px] flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left disabled:opacity-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  {demo.subject}
                </span>
                <span className="text-[11px] font-medium text-[var(--accent-hydrogen)]">
                  데모 체험
                </span>
              </div>
              <div className="my-2 overflow-x-auto text-sm font-medium text-[var(--text-primary)]">
                <MathFormula latex={demo.shortFormula} />
              </div>
              <span className="text-xs text-[var(--text-secondary)]">{demo.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

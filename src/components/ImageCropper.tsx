import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Crop, RotateCw } from 'lucide-react';

interface ImageCropperProps {
  imageDataUrl: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string, mimeType: string) => void;
  isProcessing: boolean;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragTarget = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export const ImageCropper: React.FC<ImageCropperProps> = ({
  imageDataUrl,
  onCancel,
  onConfirm,
  isProcessing,
}) => {
  const [rotation, setRotation] = useState(0);
  const [rotatedUrl, setRotatedUrl] = useState(imageDataUrl);
  const [crop, setCrop] = useState<CropRect>({ x: 0.08, y: 0.14, w: 0.84, h: 0.72 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const dragState = useRef<{
    target: DragTarget;
    startX: number;
    startY: number;
    initialCrop: CropRect;
  }>({
    target: null,
    startX: 0,
    startY: 0,
    initialCrop: { x: 0.08, y: 0.14, w: 0.84, h: 0.72 },
  });

  // Apply 90-deg rotations cleanly into rotatedUrl
  useEffect(() => {
    if (rotation % 360 === 0) {
      setRotatedUrl(imageDataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const rad = ((rotation % 360) * Math.PI) / 180;
      const swap = (rotation / 90) % 2 !== 0;
      canvas.width = swap ? img.height : img.width;
      canvas.height = swap ? img.width : img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      setRotatedUrl(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.src = imageDataUrl;
  }, [imageDataUrl, rotation]);

  const startDrag = (target: DragTarget, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      initialCrop: { ...crop },
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const { target, startX, startY, initialCrop } = dragState.current;
    if (!target || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dx = (e.clientX - startX) / rect.width;
    const dy = (e.clientY - startY) / rect.height;
    const minSize = 0.14;

    let next = { ...initialCrop };

    if (target === 'move') {
      next.x = Math.max(0, Math.min(1 - initialCrop.w, initialCrop.x + dx));
      next.y = Math.max(0, Math.min(1 - initialCrop.h, initialCrop.y + dy));
    } else if (target === 'nw') {
      const newX = Math.max(0, Math.min(initialCrop.x + initialCrop.w - minSize, initialCrop.x + dx));
      const newY = Math.max(0, Math.min(initialCrop.y + initialCrop.h - minSize, initialCrop.y + dy));
      next.w = initialCrop.x + initialCrop.w - newX;
      next.h = initialCrop.y + initialCrop.h - newY;
      next.x = newX;
      next.y = newY;
    } else if (target === 'ne') {
      const newY = Math.max(0, Math.min(initialCrop.y + initialCrop.h - minSize, initialCrop.y + dy));
      next.w = Math.max(minSize, Math.min(1 - initialCrop.x, initialCrop.w + dx));
      next.h = initialCrop.y + initialCrop.h - newY;
      next.y = newY;
    } else if (target === 'sw') {
      const newX = Math.max(0, Math.min(initialCrop.x + initialCrop.w - minSize, initialCrop.x + dx));
      next.w = initialCrop.x + initialCrop.w - newX;
      next.h = Math.max(minSize, Math.min(1 - initialCrop.y, initialCrop.h + dy));
      next.x = newX;
    } else if (target === 'se') {
      next.w = Math.max(minSize, Math.min(1 - initialCrop.x, initialCrop.w + dx));
      next.h = Math.max(minSize, Math.min(1 - initialCrop.y, initialCrop.h + dy));
    }

    setCrop(next);
  };

  const endDrag = () => {
    dragState.current.target = null;
  };

  const handleConfirmCrop = () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth) {
      onConfirm(rotatedUrl, 'image/jpeg');
      return;
    }

    const sx = Math.round(crop.x * img.naturalWidth);
    const sy = Math.round(crop.y * img.naturalHeight);
    const sw = Math.max(24, Math.round(crop.w * img.naturalWidth));
    const sh = Math.max(24, Math.round(crop.h * img.naturalHeight));

    const canvas = document.createElement('canvas');
    // Cap max dimension at 1600px for crisp OCR + fast upload
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onConfirm(rotatedUrl, 'image/jpeg');
      return;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    onConfirm(canvas.toDataURL('image/jpeg', 0.92), 'image/jpeg');
  };

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isProcessing}
          className="pressable hover-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>다시 찍기</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Crop className="h-4 w-4 text-[var(--accent-wolfram)]" aria-hidden="true" />
          <span>풀고 싶은 문제 영역만 맞춰 주세요</span>
        </div>

        <button
          type="button"
          onClick={() => setRotation((r) => (r + 90) % 360)}
          disabled={isProcessing}
          className="pressable hover-surface inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)]"
          aria-label="이미지 90도 회전"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          <span>회전</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-card)]">
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="img-frame relative mx-auto w-full select-none overflow-hidden rounded-xl bg-[#0b0d0e]"
          style={{ touchAction: 'none' }}
        >
          <img
            ref={imgRef}
            src={rotatedUrl}
            alt="촬영된 문제 이미지"
            className="block max-h-[60dvh] w-full object-contain"
            draggable={false}
          />

          {/* Dim outside region */}
          <div
            onPointerDown={(e) => startDrag('move', e)}
            className="absolute cursor-move border-2 border-[var(--accent-wolfram)] shadow-[0_0_0_9999px_rgba(0,0,0,0.52)]"
            style={{
              left: `${crop.x * 100}%`,
              top: `${crop.y * 100}%`,
              width: `${crop.w * 100}%`,
              height: `${crop.h * 100}%`,
            }}
          >
            {/* 4 Corner Handles with 44x44px hit areas */}
            {(
              [
                { id: 'nw' as const, pos: '-left-5 -top-5 cursor-nwse-resize', dot: 'left-4 top-4' },
                { id: 'ne' as const, pos: '-right-5 -top-5 cursor-nesw-resize', dot: 'right-4 top-4' },
                { id: 'sw' as const, pos: '-left-5 -bottom-5 cursor-nesw-resize', dot: 'left-4 bottom-4' },
                { id: 'se' as const, pos: '-right-5 -bottom-5 cursor-nwse-resize', dot: 'right-4 bottom-4' },
              ] as const
            ).map((handle) => (
              <button
                key={handle.id}
                type="button"
                onPointerDown={(e) => startDrag(handle.id, e)}
                aria-label={`${handle.id} 크롭 모서리 조절`}
                className={`absolute ${handle.pos} flex h-11 w-11 items-center justify-center bg-transparent`}
              >
                <span className="h-3.5 w-3.5 rounded-full border-2 border-[#111315] bg-[var(--accent-wolfram)] shadow-sm" />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setCrop({ x: 0.02, y: 0.02, w: 0.96, h: 0.96 })}
            className="pressable hover-surface min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-sm font-medium text-[var(--text-secondary)]"
          >
            전체 영역 선택
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleConfirmCrop}
            className="pressable inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-wolfram)] px-6 text-sm font-semibold text-[#111315] disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{isProcessing ? '인식 및 풀이 중...' : '이 문제 해설 보기'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};

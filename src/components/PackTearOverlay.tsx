import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Scissors } from 'lucide-react';
import { ActivePack, TicketDefinition } from '../types/ticket';
import { audioEngine } from '../lib/audioEngine';
import { formatCurrency } from '../lib/ticketGenerator';

interface PackTearOverlayProps {
  pack: ActivePack;
  definition: TicketDefinition;
  onTearComplete: () => void;
  onCancelBack: () => void;
}

interface TearFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vRot: number;
}

export const PackTearOverlay: React.FC<PackTearOverlayProps> = ({
  pack,
  definition,
  onTearComplete,
  onCancelBack,
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flakesRef = useRef<TearFlake[]>([]);
  const rafRef = useRef<number | null>(null);

  const [tearProgress, setTearProgress] = useState(0); // 0..1
  const [isDragging, setIsDragging] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);
  const openedRef = useRef(false);

  const spawnTearFlakes = (normX: number, count: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const x = normX * canvas.clientWidth;
    const y = 66;
    const colors = ['#F7DF94', '#E5B85C', '#FFF5D1', '#C8CDD4'];
    for (let i = 0; i < count; i++) {
      flakesRef.current.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.35) * 4.5,
        vy: -2.2 - Math.random() * 3.8,
        size: 3.5 + Math.random() * 5,
        color: colors[i % colors.length],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }
    if (rafRef.current === null) {
      const step = () => {
        const c = canvasRef.current;
        if (!c) {
          rafRef.current = null;
          return;
        }
        const ctx = c.getContext('2d');
        if (!ctx) {
          rafRef.current = null;
          return;
        }
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = c.clientWidth;
        const h = c.clientHeight;
        if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
          c.width = Math.round(w * dpr);
          c.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const alive: TearFlake[] = [];
        for (const f of flakesRef.current) {
          f.x += f.vx;
          f.y += f.vy;
          f.vy += 0.16;
          f.rot += f.vRot;
          f.alpha -= 0.025;
          if (f.alpha > 0.02) {
            alive.push(f);
            ctx.save();
            ctx.globalAlpha = f.alpha;
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.fillStyle = f.color;
            ctx.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.65);
            ctx.restore();
          }
        }
        flakesRef.current = alive;
        if (alive.length > 0) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = window.requestAnimationFrame(step);
    }
  };

  useEffect(() => {
    return () => {
      audioEngine.stopTear();
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const finishOpening = () => {
    if (openedRef.current) return;
    openedRef.current = true;
    setTearProgress(1);
    setIsOpened(true);
    setIsDragging(false);
    isDraggingRef.current = false;
    audioEngine.playTearComplete();
    spawnTearFlakes(0.5, 22);
    spawnTearFlakes(0.85, 18);
    window.setTimeout(() => {
      onTearComplete();
    }, 520);
  };

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (openedRef.current) return;
    const strip = stripRef.current;
    if (!strip) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = strip.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    isDraggingRef.current = true;
    setIsDragging(true);
    lastXRef.current = e.clientX;
    const next = Math.max(tearProgress, rel * 0.85);
    setTearProgress(next);
    audioEngine.updateTear(10, next);
    spawnTearFlakes(next, 5);
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || openedRef.current) return;
    const strip = stripRef.current;
    if (!strip) return;
    const rect = strip.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const dx = Math.abs(e.clientX - lastXRef.current);
    lastXRef.current = e.clientX;

    // Allow forward tearing only (feels authentic like ripping a real sealed pouch)
    if (rel > tearProgress) {
      setTearProgress(rel);
      audioEngine.updateTear(dx, rel);
      if (dx > 2) spawnTearFlakes(rel, Math.min(6, Math.max(2, Math.round(dx / 8))));
    } else if (dx > 4) {
      audioEngine.updateTear(dx * 0.5, tearProgress);
    }

    if (rel >= 0.72) {
      finishOpening();
    }
  };

  const handleStripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    setIsDragging(false);
    audioEngine.stopTear();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (tearProgress >= 0.65 && !openedRef.current) {
      finishOpening();
    }
  };

  // Smooth peel transform for top flap
  const flapTranslateY = isOpened ? -110 : -tearProgress * 22;
  const flapRotate = isOpened ? -16 : -tearProgress * 9;
  const flapOpacity = isOpened ? 0 : 1;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[440px] flex-col justify-between px-4 pb-6 pt-3">
      {/* Top back bar */}
      <div className="flex w-full items-center justify-between border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => {
            audioEngine.stopTear();
            onCancelBack();
          }}
          className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#E8DFCE] transition-colors hover:text-[#F5D280]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回大厅</span>
        </button>

        <div className="text-xs text-[#C7D3CB]">
          {definition.isFree ? '免费体验包' : `${pack.requestedCount} 张 · ${formatCurrency(pack.totalCost)}`}
        </div>
      </div>

      {/* Heading */}
      <div className="my-4 text-center">
        <h1 className="font-display text-2xl font-black text-[#FFF7E2]">
          {definition.isFree ? '撕开免费体验袋' : `撕开「${definition.name}」包装袋`}
        </h1>
        <p className="mt-1.5 text-xs text-[#BDD0C6]">
          按住虚线封口向右滑动撕开，取出卡片
        </p>
      </div>

      {/* Physical Sealed Foil Pouch anchored toward the middle-lower thumb zone */}
      <div className="relative mx-auto w-full max-w-[380px]">
        {/* Stacked card edges peeking behind when tearing */}
        <div
          className={`pointer-events-none absolute inset-x-4 top-5 h-[92%] rounded-2xl bg-[#EAE2CF] shadow-lg transition-transform duration-500 ${
            isOpened ? '-translate-y-7 scale-[1.02]' : ''
          }`}
          aria-hidden="true"
        />
        {pack.requestedCount > 1 && (
          <div
            className={`pointer-events-none absolute inset-x-2.5 top-7 h-[90%] rounded-2xl bg-[#D9CFBA] shadow-md transition-transform duration-500 ${
              isOpened ? '-translate-y-4' : ''
            }`}
            aria-hidden="true"
          />
        )}

        {/* Main Pouch Body */}
        <div className="relative overflow-visible rounded-2xl shadow-[0_28px_65px_rgba(0,0,0,0.58)]">
          {/* Confetti particle canvas floating above tear line */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute -top-10 inset-x-0 z-40 h-[160px] w-full"
            aria-hidden="true"
          />

          {/* Top Tear-Off Flap (rotates and flies off!) */}
          <div
            style={{
              transform: `translate3d(0, ${flapTranslateY}px, 0) rotate(${flapRotate}deg)`,
              transformOrigin: 'left bottom',
              opacity: flapOpacity,
            }}
            className="relative z-30 transition-[transform,opacity] duration-300 ease-out"
          >
            {/* Crimped foil top edge */}
            <div
              className="flex h-[68px] items-center justify-between overflow-hidden rounded-t-2xl border-x border-t border-[#E5C97B]/50 bg-gradient-to-r from-[#C89F45] via-[#F7E09B] to-[#BC9035] px-5 shadow-md"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 3px, rgba(0,0,0,0.06) 3px, rgba(0,0,0,0.06) 6px), linear-gradient(120deg, #C89F45 0%, #F7E09B 45%, #B88B2F 100%)',
              }}
            >
              <div className="flex items-center gap-2 text-sm font-black tracking-wider text-[#4C3100]">
                <Scissors className="h-4 w-4" />
                <span>{definition.isFree ? '福利体验封装' : '原装塑封撕口'}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#5C3B00]">
                {pack.isFullBook ? '整套 20 张' : `${pack.requestedCount} 张装`}
              </span>
            </div>
          </div>

          {/* Interactive Tear Strip Track */}
          <div
            ref={stripRef}
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerCancel={handleStripPointerUp}
            className={`relative z-30 flex h-[48px] w-full touch-none items-center overflow-hidden border-x border-[#E5C97B]/50 bg-[#1B1206] select-none ${
              isOpened ? 'pointer-events-none opacity-0' : 'cursor-grab active:cursor-grabbing'
            }`}
            aria-label="向右滑动撕开包装袋"
          >
            {/* Revealed dark slit gap showing golden paper inside */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#2E1A04] via-[#4A2E0B] to-[#E5B85C]"
              style={{ width: `${Math.round(tearProgress * 100)}%` }}
            />

            {/* Perforated dashed line */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#F7DC92]/70" />

            {/* Moving tear handle */}
            <div
              className="pointer-events-none relative z-10 flex h-9 items-center gap-1 rounded-full border border-[#FFF1C4] bg-gradient-to-r from-[#E5B85C] to-[#F7DE95] px-3 text-xs font-bold text-[#2A1B02] shadow-lg transition-transform duration-75"
              style={{
                transform: `translate3d(${Math.min(
                  84,
                  Math.max(2, tearProgress * 82)
                )}%, 0, 0)`,
              }}
            >
              <span>{isDragging ? '继续右滑' : '向右撕开'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>

            <span className="pointer-events-none ml-auto pr-4 font-mono-num text-[11px] font-semibold text-[#F6DF9C]">
              {Math.round(tearProgress * 100)}%
            </span>
          </div>

          {/* Lower Sealed Pouch Body */}
          <div
            className={`relative z-20 overflow-hidden rounded-b-2xl border-x border-b border-[#E5C97B]/40 bg-gradient-to-br ${definition.surfaceClass} transition-transform duration-500 ${
              isOpened ? 'translate-y-3 opacity-90' : ''
            }`}
          >
            <div className="relative h-[250px] w-full overflow-hidden sm:h-[276px]">
              {!imgFailed && (
                <img
                  src={definition.artworkUrl}
                  alt={definition.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className={`h-full w-full object-cover object-center ${definition.imageScaleClass ?? ''} opacity-88`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/42 to-black/32" />

              {/* Foil sheen diagonal reflection */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(115deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 32%, rgba(255,255,255,0.12) 52%, rgba(255,255,255,0) 74%)',
                }}
              />

              <div className="relative z-10 flex h-full flex-col justify-between p-6 text-[#FFF8EB]">
                <div className="flex items-start justify-between">
                  <span className="font-mono-num text-xs tracking-wider text-[#F5DE9D]">
                    {definition.isFree ? '公益免费体验' : `单张 ¥${definition.price}`}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#F7DC92]">
                    {pack.requestedCount} 张装
                  </span>
                </div>

                <div className="text-center">
                  <div className="text-xs tracking-[0.2em] text-[#F2DC9F]/90">
                    {definition.isFree ? '好运再起 · 免费领奖' : '原装封口 · 祝您鸿运'}
                  </div>
                  <h2 className="font-display mt-1.5 text-4xl font-black tracking-wide text-[#FFF7E2] drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)]">
                    {definition.name}
                  </h2>
                  <p className="mt-2 text-xs text-[#F2E6CE]/90">
                    最高单张可赢 {formatCurrency(definition.maxPrize)}
                  </p>
                </div>

                <div className="border-t border-white/20 pt-3.5 text-center text-xs text-[#F4E1AB]">
                  {pack.isFullBook
                    ? `整套保底返奖不低于 ${formatCurrency(pack.guaranteedMinWin)}`
                    : definition.isFree
                      ? '中奖率约 58% · 奖金小巧助你攒回本金'
                      : '内含随机中奖卡片 · 有机会爆出超级巨奖'}
                </div>
              </div>
            </div>

            {/* Bottom crimped foil edge */}
            <div
              className="h-4 w-full"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 3px, rgba(0,0,0,0.12) 3px, rgba(0,0,0,0.12) 6px), linear-gradient(90deg, #B58B34, #F2D785, #B58B34)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Quick accessible button */}
      <button
        type="button"
        onClick={finishOpening}
        disabled={isOpened}
        className="mt-7 inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E5B85C]/45 bg-[#E5B85C]/12 px-5 py-2 text-sm font-semibold text-[#F7DC98] transition-colors hover:bg-[#E5B85C]/22 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B85C]"
      >
        <Scissors className="h-4 w-4" />
        <span>{isOpened ? '包装已撕开，正在取出卡片...' : '直接一键撕开包装'}</span>
      </button>
    </div>
  );
};

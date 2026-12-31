import React, { useEffect, useRef, useState } from 'react';
import { BrushSizeId, FoilPalette } from '../types/ticket';
import { audioEngine } from '../lib/audioEngine';

interface FoilParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  color: string;
}

interface ScratchSurfaceProps {
  /** Key identifying a fresh card instance; changing resets the foil */
  resetKey: string;
  palette: FoilPalette;
  brushSize: BrushSizeId;
  /** Zone IDs registered within children via data-scratch-zone="<id>" */
  zoneIds: string[];
  revealedZones: Set<string>;
  onZoneRevealed: (zoneId: string) => void;
  onFirstScratch?: () => void;
  /** Trigger to smoothly clear all remaining zones at once */
  revealAllSignal: number;
  /** Disable scratching once ticket is completely settled */
  disabled?: boolean;
  /** Optional custom label drawn inside foil zones */
  zoneHintMap?: Record<string, string>;
  className?: string;
  children: React.ReactNode;
}

const BRUSH_RADII: Record<BrushSizeId, number> = {
  small: 14,
  medium: 21,
  large: 30,
};

const PALETTE_STYLES: Record<
  FoilPalette,
  {
    stops: [string, string, string, string, string];
    stripe: string;
    border: string;
    text: string;
    flakes: string[];
  }
> = {
  silver: {
    stops: ['#B9C0C8', '#EEF2F6', '#AEB6BF', '#E3E8EE', '#959FA9'],
    stripe: 'rgba(255,255,255,0.28)',
    border: 'rgba(84,96,110,0.52)',
    text: 'rgba(56,66,76,0.82)',
    flakes: ['#DCE2E8', '#F6F8FA', '#A7B1BC', '#C5CDD6'],
  },
  gold: {
    stops: ['#C99E44', '#F7DE95', '#B98C31', '#F0D078', '#A57925'],
    stripe: 'rgba(255,248,220,0.34)',
    border: 'rgba(122,82,12,0.56)',
    text: 'rgba(92,58,6,0.85)',
    flakes: ['#F7DE95', '#D6AC4C', '#FFF0BA', '#B98C31'],
  },
  'sapphire-silver': {
    stops: ['#90A5C4', '#DCE7F5', '#7B93B8', '#CAD9EC', '#6B82A6'],
    stripe: 'rgba(255,255,255,0.26)',
    border: 'rgba(38,60,96,0.56)',
    text: 'rgba(28,46,78,0.84)',
    flakes: ['#DCE7F5', '#A5B9D6', '#EFF5FC', '#7E97BC'],
  },
  bronze: {
    stops: ['#A88961', '#E3CAA6', '#94744C', '#D8BC93', '#7E603C'],
    stripe: 'rgba(255,242,220,0.25)',
    border: 'rgba(82,58,30,0.58)',
    text: 'rgba(68,46,20,0.85)',
    flakes: ['#E3CAA6', '#B9986E', '#F3E3CA', '#8F6F47'],
  },
};

interface ZoneRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Compute an element's exact untransformed CSS layout coordinates relative to `ancestor`.
 * Unlike `getBoundingClientRect()`, this is 100% immune to parent scale/translate/rotate animations!
 */
function getLayoutRectRelativeTo(el: HTMLElement, ancestor: HTMLElement): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;

  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent = node.offsetParent as HTMLElement | null;
    if (parent && parent !== ancestor) {
      x += parent.clientLeft;
      y += parent.clientTop;
    } else if (parent === ancestor) {
      break;
    }
    node = parent;
  }

  // Fallback check if ancestor was not in the offsetParent chain (e.g. static positioning)
  if (node !== ancestor && !ancestor.contains(node)) {
    const aRect = ancestor.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const scaleX = aRect.width > 0 ? ancestor.offsetWidth / aRect.width : 1;
    const scaleY = aRect.height > 0 ? ancestor.offsetHeight / aRect.height : 1;
    return {
      x: (eRect.left - aRect.left) * scaleX,
      y: (eRect.top - aRect.top) * scaleY,
      w: el.offsetWidth,
      h: el.offsetHeight,
    };
  }

  return {
    x,
    y,
    w: el.offsetWidth,
    h: el.offsetHeight,
  };
}

export const ScratchSurface: React.FC<ScratchSurfaceProps> = ({
  resetKey,
  palette,
  brushSize,
  zoneIds,
  revealedZones,
  onZoneRevealed,
  onFirstScratch,
  revealAllSignal,
  disabled = false,
  zoneHintMap,
  className = '',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const foilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const zonesRef = useRef<ZoneRect[]>([]);
  const revealedRef = useRef<Set<string>>(new Set(revealedZones));
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hasScratchedRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const particlesRef = useRef<FoilParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const coinCursorRef = useRef<HTMLDivElement | null>(null);

  const [isPointerInside, setIsPointerInside] = useState(false);

  // Sync revealed ref
  useEffect(() => {
    revealedRef.current = new Set(revealedZones);
  }, [revealedZones]);

  // Measure zones in exact layout coordinates so foil hugs every box 1:1
  const measureZones = (): ZoneRect[] => {
    const container = containerRef.current;
    if (!container) return [];
    const elements = container.querySelectorAll<HTMLElement>('[data-scratch-zone]');
    const list: ZoneRect[] = [];
    elements.forEach((el) => {
      const id = el.getAttribute('data-scratch-zone');
      if (!id) return;
      const box = getLayoutRectRelativeTo(el, container);
      if (box.w <= 0 || box.h <= 0) return;
      const computed = window.getComputedStyle(el);
      const radius = parseFloat(computed.borderTopLeftRadius) || 10;
      list.push({
        id,
        x: box.x,
        y: box.y,
        w: box.w,
        h: box.h,
        radius,
      });
    });
    zonesRef.current = list;
    return list;
  };

  // Paint metallic foil layer onto every unrevealed zone
  const paintFoil = (onlyReset = false) => {
    const container = containerRef.current;
    const canvas = foilCanvasRef.current;
    const pCanvas = particleCanvasRef.current;
    if (!container || !canvas || !pCanvas) return;

    const width = Math.max(1, container.offsetWidth);
    const height = Math.max(1, container.offsetHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    sizeRef.current = { width, height, dpr };

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    pCanvas.width = Math.round(width * dpr);
    pCanvas.height = Math.round(height * dpr);
    pCanvas.style.width = `${width}px`;
    pCanvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const zones = measureZones();
    const style = PALETTE_STYLES[palette];

    zones.forEach((zone) => {
      if (!onlyReset && revealedRef.current.has(zone.id)) return;

      // Slight +1px bleed ensures borders underneath never peek unevenly around anti-aliased foil edges
      const fx = zone.x;
      const fy = zone.y;
      const fw = zone.w;
      const fh = zone.h;

      ctx.save();
      drawRoundedRectPath(ctx, fx, fy, fw, fh, zone.radius);
      ctx.clip();

      // Brushed diagonal metallic gradient
      const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      grad.addColorStop(0, style.stops[0]);
      grad.addColorStop(0.24, style.stops[1]);
      grad.addColorStop(0.5, style.stops[2]);
      grad.addColorStop(0.76, style.stops[3]);
      grad.addColorStop(1, style.stops[4]);
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);

      // Subtle diagonal security stripes
      ctx.strokeStyle = style.stripe;
      ctx.lineWidth = Math.max(2, Math.min(4.5, fw * 0.045));
      for (let offset = -fh; offset < fw + fh; offset += 12) {
        ctx.beginPath();
        ctx.moveTo(fx + offset, fy);
        ctx.lineTo(fx + offset + fh * 0.58, fy + fh);
        ctx.stroke();
      }

      // Fine metallic grain dots
      const dotCount = Math.min(140, Math.floor((fw * fh) / 48));
      for (let i = 0; i < dotCount; i++) {
        const dx = fx + Math.random() * fw;
        const dy = fy + Math.random() * fh;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(dx, dy, 1.5, 1.5);
      }

      // Center embossed label sized cleanly to cell dimensions
      const label = zoneHintMap?.[zone.id] ?? (fw > 76 ? '刮开涂层' : '刮开');
      const fontSize = Math.max(10, Math.min(14, Math.min(fw * 0.24, fh * 0.28)));
      ctx.fillStyle = style.text;
      ctx.font = `700 ${fontSize}px "Noto Sans SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, fx + fw / 2, fy + fh / 2);

      // Inner foil rim precisely hugging the underlying box contour
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 1.5;
      drawRoundedRectPath(ctx, fx + 0.75, fy + 0.75, fw - 1.5, fh - 1.5, zone.radius);
      ctx.stroke();

      ctx.restore();
    });
  };

  // Re-initialize foil whenever card resets (and re-sync once webfonts finish loading)
  useEffect(() => {
    hasScratchedRef.current = false;
    revealedRef.current = new Set(revealedZones);
    particlesRef.current = [];
    const raf1 = window.requestAnimationFrame(() => {
      paintFoil(revealedZones.size === 0);
    });
    let cancelled = false;
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled && !hasScratchedRef.current) {
          paintFoil(revealedRef.current.size === 0);
        }
      });
    }
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, palette]);

  // Repaint on container layout resize so foil stays locked 1:1 with DOM zones
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let lastW = 0;
    let lastH = 0;
    const ro = new ResizeObserver(() => {
      const w = container.offsetWidth;
      const h = container.offsetHeight;
      if (w > 0 && h > 0 && (Math.abs(w - lastW) > 1 || Math.abs(h - lastH) > 1)) {
        lastW = w;
        lastH = h;
        paintFoil(false);
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, palette]);

  // Particle animation loop
  const runParticleLoop = () => {
    if (rafRef.current !== null) return;
    const step = () => {
      const pCanvas = particleCanvasRef.current;
      if (!pCanvas) {
        rafRef.current = null;
        return;
      }
      const ctx = pCanvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }
      const { width, height, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const alive: FoilParticle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.96;
        p.rotation += p.vRot;
        p.alpha -= 0.038;
        if (p.alpha > 0.02) {
          alive.push(p);
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
          ctx.restore();
        }
      }
      particlesRef.current = alive;

      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      audioEngine.stopScratch();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const spawnFlakes = (x: number, y: number, count: number) => {
    const colors = PALETTE_STYLES[palette].flakes;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.1 + Math.random() * 3.1;
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.3,
        size: 2.5 + Math.random() * 4,
        alpha: 0.95,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.28,
        color: colors[i % colors.length],
      });
    }
    if (particlesRef.current.length > 120) {
      particlesRef.current.splice(0, particlesRef.current.length - 120);
    }
    runParticleLoop();
  };

  const clearZoneOnCanvas = (zone: ZoneRect, withBurst = true) => {
    const canvas = foilCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const { dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    drawRoundedRectPath(ctx, zone.x - 1.5, zone.y - 1.5, zone.w + 3, zone.h + 3, zone.radius + 1.5);
    ctx.fill();
    ctx.restore();
    if (withBurst) {
      spawnFlakes(zone.x + zone.w / 2, zone.y + zone.h / 2, 8);
    }
  };

  // Trigger quick reveal all when requested
  useEffect(() => {
    if (revealAllSignal === 0) return;
    const zones = zonesRef.current.length > 0 ? zonesRef.current : measureZones();
    zones.forEach((zone) => {
      if (!revealedRef.current.has(zone.id)) {
        revealedRef.current.add(zone.id);
        clearZoneOnCanvas(zone, true);
        onZoneRevealed(zone.id);
      }
    });
    zoneIds.forEach((id) => {
      if (!revealedRef.current.has(id)) {
        revealedRef.current.add(id);
        onZoneRevealed(id);
      }
    });
    audioEngine.stopScratch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealAllSignal]);

  const checkZoneProgress = (force = false) => {
    const now = performance.now();
    if (!force && now - lastCheckAtRef.current < 100) return;
    lastCheckAtRef.current = now;

    const canvas = foilCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const { dpr } = sizeRef.current;

    zonesRef.current.forEach((zone) => {
      if (revealedRef.current.has(zone.id)) return;
      const sx = Math.max(0, Math.floor(zone.x * dpr));
      const sy = Math.max(0, Math.floor(zone.y * dpr));
      const sw = Math.min(canvas.width - sx, Math.floor(zone.w * dpr));
      const sh = Math.min(canvas.height - sy, Math.floor(zone.h * dpr));
      if (sw <= 4 || sh <= 4) return;

      const img = ctx.getImageData(sx, sy, sw, sh);
      const data = img.data;
      const step = Math.max(3, Math.floor(Math.min(sw, sh) / 12));
      let total = 0;
      let cleared = 0;

      for (let py = Math.floor(step / 2); py < sh; py += step) {
        for (let px = Math.floor(step / 2); px < sw; px += step) {
          const alpha = data[(py * sw + px) * 4 + 3];
          total++;
          if (alpha < 110) cleared++;
        }
      }

      const ratio = total > 0 ? cleared / total : 0;
      if (ratio >= 0.44) {
        revealedRef.current.add(zone.id);
        clearZoneOnCanvas(zone, true);
        onZoneRevealed(zone.id);
      }
    });
  };

  /** Convert pointer client coords to exact canvas layout coords even during transforms */
  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? sizeRef.current.width / rect.width : 1;
    const scaleY = rect.height > 0 ? sizeRef.current.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const eraseStroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const canvas = foilCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const { dpr } = sizeRef.current;
    const radius = BRUSH_RADII[brushSize];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.floor(dist / 7));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = from.x + (to.x - from.x) * t;
      const cy = from.y + (to.y - from.y) * t;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * (0.9 + Math.random() * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const overUnrevealed = zonesRef.current.some(
      (z) =>
        !revealedRef.current.has(z.id) &&
        to.x >= z.x - radius &&
        to.x <= z.x + z.w + radius &&
        to.y >= z.y - radius &&
        to.y <= z.y + z.h + radius
    );

    if (overUnrevealed) {
      spawnFlakes(to.x, to.y, Math.min(5, Math.max(2, Math.round(dist / 10))));
      audioEngine.updateScratch(dist);
    }
  };

  const updateCoinCursor = (x: number, y: number) => {
    if (!coinCursorRef.current) return;
    coinCursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalPoint(e);
    updateCoinCursor(pt.x, pt.y);
    setIsPointerInside(true);

    if (!hasScratchedRef.current) {
      hasScratchedRef.current = true;
      onFirstScratch?.();
    }

    isDrawingRef.current = true;
    lastPointRef.current = pt;
    eraseStroke(pt, { x: pt.x + 0.5, y: pt.y + 0.5 });
    checkZoneProgress(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getLocalPoint(e);
    updateCoinCursor(pt.x, pt.y);
    if (!isDrawingRef.current || disabled || !lastPointRef.current) return;
    eraseStroke(lastPointRef.current, pt);
    lastPointRef.current = pt;
    checkZoneProgress(false);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      audioEngine.stopScratch();
      checkZoneProgress(true);
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const allRevealed = zoneIds.length > 0 && zoneIds.every((id) => revealedZones.has(id));
  const coinSize = BRUSH_RADII[brushSize] * 1.9;

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      {children}

      {/* Unified foil scratch overlay locked to exact layout coordinates */}
      <canvas
        ref={foilCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && !disabled && !allRevealed) {
            setIsPointerInside(true);
          }
        }}
        onPointerLeave={() => {
          setIsPointerInside(false);
          if (!isDrawingRef.current) audioEngine.stopScratch();
        }}
        className={`absolute left-0 top-0 z-10 touch-none ${
          disabled || allRevealed ? 'pointer-events-none' : 'cursor-none'
        }`}
        aria-label="刮奖涂层区域，按住并滑动刮开"
      />

      {/* Metallic flake particle canvas */}
      <canvas
        ref={particleCanvasRef}
        className="pointer-events-none absolute left-0 top-0 z-20"
        aria-hidden="true"
      />

      {/* Virtual brushed coin cursor preview on desktop */}
      {isPointerInside && !disabled && !allRevealed && (
        <div
          ref={coinCursorRef}
          aria-hidden="true"
          style={{ width: coinSize, height: coinSize }}
          className="pointer-events-none absolute left-0 top-0 z-30 hidden rounded-full border-2 border-[#FFF1C4] bg-gradient-to-br from-[#F7DE95]/90 via-[#E2AE46]/85 to-[#B47E1E]/90 shadow-[0_6px_14px_rgba(0,0,0,0.45)] md:flex md:items-center md:justify-center"
        >
          <span className="text-[11px] font-bold text-[#633D00]">¥</span>
        </div>
      )}
    </div>
  );
};

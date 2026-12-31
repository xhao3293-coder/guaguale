import React, { useEffect, useRef } from 'react';
import { WinTier } from '../types/ticket';

interface WinEffectOverlayProps {
  tier: WinTier;
  triggerKey: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
  shape: 'confetti' | 'spark' | 'coin';
}

const GOLD_PALETTE = ['#F7DF94', '#E5B85C', '#FFCA45', '#FFF5D1', '#D99422'];
const FESTIVE_PALETTE = ['#F7DF94', '#E5B85C', '#E84249', '#FF8E3C', '#FFF4CE', '#38D399'];

export const WinEffectOverlay: React.FC<WinEffectOverlayProps> = ({ tier, triggerKey }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (tier === 'none' || triggerKey === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];

    const spawnBurst = (
      cx: number,
      cy: number,
      count: number,
      palette: string[],
      mode: 'coin' | 'firework' | 'confetti'
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed =
          mode === 'firework'
            ? 2.8 + Math.random() * 7.2
            : mode === 'coin'
              ? 3.2 + Math.random() * 8.2
              : 3.5 + Math.random() * 10;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed * (mode === 'confetti' ? 0.95 : 1),
          vy:
            mode === 'confetti'
              ? Math.sin(angle) * speed - 4.5
              : Math.sin(angle) * speed - (mode === 'coin' ? 4.0 : 1.0),
          gravity: mode === 'firework' ? 0.095 : 0.22,
          drag: mode === 'firework' ? 0.966 : 0.985,
          size:
            mode === 'coin'
              ? 6.5 + Math.random() * 6.5
              : mode === 'firework'
                ? 3 + Math.random() * 4
                : 6 + Math.random() * 7.5,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          decay: mode === 'firework' ? 0.012 + Math.random() * 0.01 : 0.0075 + Math.random() * 0.008,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          shape: mode === 'coin' ? 'coin' : mode === 'firework' ? 'spark' : 'confetti',
        });
      }
    };

    const timers: number[] = [];

    if (tier === 'small') {
      spawnBurst(width * 0.5, height * 0.42, 34, GOLD_PALETTE, 'coin');
      spawnBurst(width * 0.5, height * 0.45, 26, FESTIVE_PALETTE, 'confetti');
    } else if (tier === 'big') {
      spawnBurst(width * 0.5, height * 0.42, 50, GOLD_PALETTE, 'coin');
      spawnBurst(width * 0.28, height * 0.34, 48, FESTIVE_PALETTE, 'firework');
      spawnBurst(width * 0.72, height * 0.34, 48, FESTIVE_PALETTE, 'firework');
      timers.push(
        window.setTimeout(() => {
          spawnBurst(width * 0.5, height * 0.28, 60, GOLD_PALETTE, 'firework');
          spawnBurst(width * 0.5, height * 0.5, 42, FESTIVE_PALETTE, 'confetti');
        }, 380)
      );
    } else if (tier === 'jackpot') {
      spawnBurst(width * 0.5, height * 0.42, 72, GOLD_PALETTE, 'coin');
      spawnBurst(width * 0.22, height * 0.3, 62, FESTIVE_PALETTE, 'firework');
      spawnBurst(width * 0.78, height * 0.3, 62, FESTIVE_PALETTE, 'firework');
      [300, 680, 1100, 1550].forEach((delay, idx) => {
        timers.push(
          window.setTimeout(() => {
            const x = width * (0.2 + ((idx * 0.23 + 0.15) % 0.6));
            const y = height * (0.22 + (idx % 2) * 0.16);
            spawnBurst(x, y, 64, idx % 2 === 0 ? GOLD_PALETTE : FESTIVE_PALETTE, 'firework');
            if (idx === 1 || idx === 3) {
              spawnBurst(width * 0.5, height * 0.4, 46, GOLD_PALETTE, 'coin');
            }
          }, delay)
        );
      });
    } else {
      // MEGA ultra-high jackpot fireworks festival!
      spawnBurst(width * 0.5, height * 0.44, 96, GOLD_PALETTE, 'coin');
      spawnBurst(width * 0.18, height * 0.28, 72, FESTIVE_PALETTE, 'firework');
      spawnBurst(width * 0.82, height * 0.28, 72, FESTIVE_PALETTE, 'firework');
      spawnBurst(width * 0.5, height * 0.2, 82, GOLD_PALETTE, 'firework');
      [280, 620, 960, 1320, 1720, 2150].forEach((delay, idx) => {
        timers.push(
          window.setTimeout(() => {
            const x = width * (0.16 + ((idx * 0.19 + 0.12) % 0.68));
            const y = height * (0.18 + (idx % 3) * 0.12);
            spawnBurst(x, y, 76, idx % 2 === 0 ? GOLD_PALETTE : FESTIVE_PALETTE, 'firework');
            spawnBurst(width * 0.5, height * 0.45, idx % 2 === 0 ? 52 : 34, GOLD_PALETTE, 'coin');
            if (idx === 2 || idx === 5) {
              spawnBurst(width * 0.3, height * 0.35, 45, FESTIVE_PALETTE, 'confetti');
              spawnBurst(width * 0.7, height * 0.35, 45, FESTIVE_PALETTE, 'confetti');
            }
          }, delay)
        );
      });
    }

    let rafId = 0;
    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0.015 || p.y > height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.shape === 'coin') {
          const squeeze = Math.cos(p.rotation * 2.2);
          ctx.scale(Math.max(0.25, Math.abs(squeeze)), 1);
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.strokeStyle = '#9E680C';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (p.shape === 'spark') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3.2, p.size, p.size * 0.62);
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [tier, triggerKey]);

  if (tier === 'none' || triggerKey === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
    />
  );
};

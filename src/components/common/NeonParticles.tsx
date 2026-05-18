'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  alphaDir: number;
}

const COLORS = ['#ffd37a', '#ff7d66', '#5df2ff'];

function randomBetween(a: number, b: number) {
  return a + Math.random() * (b - a);
}

export default function NeonParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let raf = 0;
    let lastFrame = 0;
    const FRAME_BUDGET = window.innerWidth < 768 ? 40 : 33;

    function resize() {
      if (!canvas) return;
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }

    const count = window.innerWidth < 768 ? 12 : window.innerWidth < 1280 ? 20 : 34;

    function makeParticle(): Particle {
      return {
        x: Math.random() * (canvas?.width ?? 800),
        y: Math.random() * (canvas?.height ?? 600),
        vx: randomBetween(-0.22, 0.22),
        vy: randomBetween(-0.28, -0.08),
        radius: randomBetween(1.2, 2.8),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: randomBetween(0.2, 0.7),
        alphaDir: Math.random() > 0.5 ? 1 : -1,
      };
    }

    resize();
    const particles: Particle[] = Array.from({ length: count }, makeParticle);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let visible = true;
    const visObs = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    visObs.observe(canvas);

    function draw(ts: number) {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      if (ts - lastFrame < FRAME_BUDGET) return;
      lastFrame = ts;

      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha += p.alphaDir * 0.004;
        if (p.alpha <= 0.1 || p.alpha >= 0.75) p.alphaDir *= -1;

        if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      }
    }

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      visObs.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden
    />
  );
}

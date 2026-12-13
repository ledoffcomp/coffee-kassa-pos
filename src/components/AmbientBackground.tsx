import { useEffect, useRef } from 'react';

interface Props {
  view: 'cash' | 'hist' | 'shift' | 'menu';
  theme: 'dark' | 'light';
  enabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  phase: number;
  variant: number;
}

export function AmbientBackground({ view, theme, enabled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const count = view === 'shift' ? 24 : 26;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: view === 'cash' ? -(0.25 + Math.random() * 0.45) : (Math.random() - 0.5) * 0.35 - 0.15,
      size: 16 + Math.random() * 26,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.008,
      alpha: 0.12 + Math.random() * 0.18,
      phase: Math.random() * Math.PI * 2,
      variant: i % 3,
    }));

    const isLight = theme === 'light';
    let t = 0;

    const drawBean = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha * (isLight ? 0.85 : 1);
      ctx.fillStyle = p.variant === 0 ? '#ff8a3d' : '#b86b35';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isLight ? '#eef1f6' : '#0d0f13';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-p.size * 0.42, 0);
      ctx.quadraticCurveTo(0, p.size * 0.18, p.size * 0.42, 0);
      ctx.stroke();
      ctx.restore();
    };

    const drawSteam = () => {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const baseX = (w / 5) * (i + 1) + Math.sin(t * 0.008 + i) * 40;
        const grad = ctx.createLinearGradient(baseX, h, baseX, h * 0.15);
        grad.addColorStop(0, 'rgba(255, 138, 61, 0)');
        grad.addColorStop(0.5, isLight ? 'rgba(255, 138, 61, 0.09)' : 'rgba(255, 179, 107, 0.08)');
        grad.addColorStop(1, 'rgba(255, 138, 61, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 34 + i * 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let y = h; y > h * 0.1; y -= 24) {
          const x = baseX + Math.sin(y * 0.008 - t * 0.018 + i * 1.4) * 36;
          if (y === h) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawBanknote = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot + Math.sin(t * 0.015 + p.phase) * 0.18);
      const scaleY = 0.72 + Math.cos(t * 0.02 + p.phase) * 0.25;
      ctx.scale(1, scaleY);
      ctx.globalAlpha = p.alpha * (isLight ? 1.05 : 1.15);

      const bw = p.size * 2.1;
      const bh = p.size * 1.05;
      const colors = [
        ['#3ddc97', '#1c8c5c'],
        ['#ff8a3d', '#c45b18'],
        ['#60a5fa', '#2563eb'],
      ][p.variant];

      const grad = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(1, colors[1]);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 7);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-bw / 2 + 5, -bh / 2 + 5, bw - 10, bh - 10);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `800 ${Math.round(bh * 0.56)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('₽', 0, 1);
      ctx.restore();
    };

    const drawReceipt = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      const rw = p.size * 1.15;
      const rh = p.size * 1.55;
      ctx.fillStyle = isLight ? '#64748b' : '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 5);
      ctx.fill();
      ctx.fillStyle = isLight ? '#eef1f6' : '#0d0f13';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-rw * 0.34, -rh * 0.3 + i * (rh * 0.18), rw * (i === 3 ? 0.42 : 0.68), 2.5);
      }
      ctx.restore();
    };

    const drawMenuShape = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      if (p.variant === 0) {
        // Tea leaf
        ctx.fillStyle = '#3ddc97';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.variant === 1) {
        // Warm glow ring (cup rim)
        ctx.strokeStyle = '#ff8a3d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Soft spark
        ctx.fillStyle = '#ffb56b';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const loop = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);

      if (view === 'cash') {
        drawSteam();
      }

      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.01 + p.phase) * 0.22;
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.y < -60) {
          p.y = h + 60;
          p.x = Math.random() * w;
        }
        if (p.y > h + 60) {
          p.y = -60;
          p.x = Math.random() * w;
        }
        if (p.x < -80) p.x = w + 80;
        if (p.x > w + 80) p.x = -80;

        if (view === 'cash') drawBean(p);
        else if (view === 'shift') drawBanknote(p);
        else if (view === 'hist') drawReceipt(p);
        else drawMenuShape(p);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [view, theme, enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
}

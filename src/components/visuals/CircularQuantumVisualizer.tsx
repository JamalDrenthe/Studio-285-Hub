import { useEffect, useRef } from 'react';
import { demoAudioEngine } from '../../services/demoAudioEngine';

interface CircularQuantumVisualizerProps {
  active: boolean;
  mode?: 'feed' | 'record' | 'sphere';
  recording?: boolean;
  liveLevel?: number; // 0 to 1
  reducedMotion?: boolean;
  size?: number;
  width?: number;
  height?: number;
  className?: string;
}

export function CircularQuantumVisualizer({
  active,
  mode = 'feed',
  recording = false,
  liveLevel = 0,
  reducedMotion = false,
  size = 280,
  width,
  height,
  className = '',
}: CircularQuantumVisualizerProps) {
  const canvasWidth = width ?? size;
  const canvasHeight = height ?? size;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ active, mode, recording, liveLevel, reducedMotion });
  stateRef.current = { active, mode, recording, liveLevel, reducedMotion };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const drawSphereMode = (
      t: number,
      energy: number,
      freq: Uint8Array,
      w: number,
      h: number
    ) => {
      const cx = w / 2;
      const cy = h / 2;
      const sphereR = Math.min(w, h) * 0.36;

      // Deep ambient tri-color nebula glow behind sphere
      const leftGlow = ctx.createRadialGradient(
        cx - sphereR * 0.65,
        cy,
        sphereR * 0.08,
        cx - sphereR * 0.35,
        cy,
        sphereR * 1.45
      );
      leftGlow.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
      leftGlow.addColorStop(0.55, 'rgba(59, 130, 246, 0.12)');
      leftGlow.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, w, h);

      const rightGlow = ctx.createRadialGradient(
        cx + sphereR * 0.65,
        cy + sphereR * 0.1,
        sphereR * 0.08,
        cx + sphereR * 0.35,
        cy,
        sphereR * 1.45
      );
      rightGlow.addColorStop(0, 'rgba(245, 183, 49, 0.32)');
      rightGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.16)');
      rightGlow.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Translucent glass sphere body gradient
      const orbFill = ctx.createLinearGradient(
        cx - sphereR,
        cy - sphereR * 0.5,
        cx + sphereR,
        cy + sphereR * 0.5
      );
      orbFill.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
      orbFill.addColorStop(0.48, 'rgba(139, 92, 246, 0.14)');
      orbFill.addColorStop(1, 'rgba(245, 183, 49, 0.24)');
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.fillStyle = orbFill;
      ctx.fill();

      // Luminous outer sphere rim (multi-pass soft bloom)
      const rimGrad = ctx.createLinearGradient(cx - sphereR, cy, cx + sphereR, cy);
      rimGrad.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
      rimGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.85)');
      rimGrad.addColorStop(1, 'rgba(245, 183, 49, 0.95)');

      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.24;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.92;
      ctx.stroke();

      // Inner tilted orbital ellipses (signature Coverflow Focus rings)
      const orbits = [
        { rx: sphereR * 1.24, ry: sphereR * 0.42, rot: -0.62 + Math.sin(t * 0.4) * 0.08, alpha: 0.62 },
        { rx: sphereR * 1.18, ry: sphereR * 0.38, rot: 0.68 + Math.cos(t * 0.35) * 0.07, alpha: 0.48 },
        { rx: sphereR * 0.96, ry: sphereR * 0.72, rot: -0.25 + t * 0.08, alpha: 0.28 },
      ];
      for (const orb of orbits) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, orb.rx, orb.ry, 0, 0, Math.PI * 2);
        const oGrad = ctx.createLinearGradient(-orb.rx, 0, orb.rx, 0);
        oGrad.addColorStop(0, 'rgba(34, 211, 238, 0.85)');
        oGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.72)');
        oGrad.addColorStop(1, 'rgba(245, 183, 49, 0.85)');
        ctx.strokeStyle = oGrad;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = orb.alpha;
        ctx.stroke();
        ctx.restore();
      }

      // 7 layered horizontal silk harmonic waves sweeping through the sphere
      const strandCount = 7;
      const waveGrad = ctx.createLinearGradient(w * 0.03, cy, w * 0.97, cy);
      waveGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      waveGrad.addColorStop(0.16, 'rgba(34, 211, 238, 0.95)');
      waveGrad.addColorStop(0.48, 'rgba(168, 85, 247, 0.92)');
      waveGrad.addColorStop(0.84, 'rgba(245, 183, 49, 0.95)');
      waveGrad.addColorStop(1, 'rgba(245, 183, 49, 0)');

      for (let s = 0; s < strandCount; s++) {
        const strandNorm = (s / (strandCount - 1)) * 2 - 1; // -1 to 1
        const ampScale = 1 - Math.abs(strandNorm) * 0.52;
        const freqMult = 5.4 + (s % 3) * 0.65;
        const phaseOffset = s * 0.55;

        ctx.beginPath();
        const step = 3;
        for (let x = 0; x <= w; x += step) {
          const nx = x / w; // 0..1
          const centered = (nx - 0.5) * 2; // -1..1
          // Smooth bell envelope: highest inside sphere, tapering cleanly to edges
          const envelope = Math.exp(-centered * centered * 3.1);
          const edgeFade = Math.sin(nx * Math.PI);
          const bin = freq[Math.floor(nx * 44)] / 255;

          const baseAmp = (sphereR * 0.68 * (0.52 + energy * 0.68) + bin * 14) * ampScale;
          const y1 = Math.sin(nx * Math.PI * freqMult + t * 2.1 + phaseOffset) * baseAmp * envelope;
          const y2 =
            Math.cos(nx * Math.PI * (freqMult * 0.5) - t * 1.45 + strandNorm) *
            (baseAmp * 0.28) *
            edgeFade;
          const py = cy + y1 + y2;

          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.strokeStyle = waveGrad;
        ctx.lineWidth = s === 3 ? 2.4 : 1.3;
        ctx.globalAlpha = s === 3 ? 0.96 : 0.44 + (1 - Math.abs(strandNorm)) * 0.24;
        ctx.stroke();
      }

      // Subtle stardust energy dots around sphere
      ctx.globalAlpha = 0.72;
      for (let i = 0; i < 18; i++) {
        const ang = i * 1.37 + t * 0.14;
        const dist = sphereR * (0.45 + ((i * 29) % 100) / 115);
        const px = cx + Math.cos(ang) * dist * 1.18;
        const py = cy + Math.sin(ang) * dist * 0.88;
        const r = i % 4 === 0 ? 1.7 : 1.0;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#67E8F9' : '#FDE68A';
        ctx.fill();
      }

      ctx.restore();
    };

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (!isVisible) return;

      const {
        active: isPlaying,
        mode: curMode,
        recording: isRec,
        liveLevel: micLvl,
        reducedMotion: lowMotion,
      } = stateRef.current;
      const t = now * (lowMotion ? 0.00045 : 0.0018);

      ctx.clearRect(0, 0, canvasWidth, canvasHeight);

      const freq = demoAudioEngine.getFrequencyData();
      let avgEnergy = 0;
      for (let i = 0; i < 32; i++) avgEnergy += freq[i];
      avgEnergy = avgEnergy / (32 * 255);
      const energy = isRec
        ? Math.max(0.35, micLvl * 1.4, avgEnergy)
        : isPlaying
        ? Math.max(0.45, avgEnergy * 1.35)
        : 0.24;

      if (curMode === 'sphere') {
        drawSphereMode(t, energy, freq, canvasWidth, canvasHeight);
        return;
      }

      const cx = canvasWidth / 2;
      const cy = canvasHeight / 2;
      const minDim = Math.min(canvasWidth, canvasHeight);
      const baseRadius = minDim * 0.285;

      // Soft ambient core radial glow without heavy per-frame shadowBlur
      const radial = ctx.createRadialGradient(cx, cy, baseRadius * 0.15, cx, cy, minDim * 0.49);
      if (isRec) {
        radial.addColorStop(0, 'rgba(245, 183, 49, 0.26)');
        radial.addColorStop(0.55, 'rgba(168, 85, 247, 0.14)');
        radial.addColorStop(1, 'rgba(6, 9, 19, 0)');
      } else {
        radial.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
        radial.addColorStop(0.48, 'rgba(168, 85, 247, 0.16)');
        radial.addColorStop(1, 'rgba(6, 9, 19, 0)');
      }
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Flanking symmetrical equalizer bars for Studio 3-Koloms Feed mode (matches Image 2!)
      if (curMode === 'feed' && canvasWidth > minDim * 1.15) {
        const sideBars = 14;
        const barSpacing = 6;
        const startOffset = baseRadius + 46;
        for (let i = 0; i < sideBars; i++) {
          const falloff = 1 - i / sideBars;
          const bin = freq[(i * 3) % 48] / 255;
          const pulse = Math.abs(Math.sin(t * 2.2 + i * 0.55)) * (isPlaying ? 1 : 0.42);
          const barH = Math.max(
            8,
            (18 + (bin * 32 + pulse * 28) * (0.45 + energy)) * (0.35 + falloff * 0.72)
          );

          // Left cyan bar
          const lx = cx - startOffset - i * barSpacing;
          if (lx > 6) {
            const lg = ctx.createLinearGradient(lx, cy - barH, lx, cy + barH);
            lg.addColorStop(0, 'rgba(34, 211, 238, 0.12)');
            lg.addColorStop(0.5, 'rgba(34, 211, 238, 0.82)');
            lg.addColorStop(1, 'rgba(34, 211, 238, 0.12)');
            ctx.strokeStyle = lg;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(lx, cy - barH * 0.5);
            ctx.lineTo(lx, cy + barH * 0.5);
            ctx.stroke();
          }

          // Right violet/magenta bar
          const rx = cx + startOffset + i * barSpacing;
          if (rx < canvasWidth - 6) {
            const rg = ctx.createLinearGradient(rx, cy - barH, rx, cy + barH);
            rg.addColorStop(0, 'rgba(168, 85, 247, 0.12)');
            rg.addColorStop(0.5, 'rgba(217, 70, 239, 0.82)');
            rg.addColorStop(1, 'rgba(168, 85, 247, 0.12)');
            ctx.strokeStyle = rg;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(rx, cy - barH * 0.5);
            ctx.lineTo(rx, cy + barH * 0.5);
            ctx.stroke();
          }
        }
      }

      // Radial frequency ticks around the cymatic ring
      const tickCount = 84;
      for (let i = 0; i < tickCount; i++) {
        const angle = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
        const bin = freq[i % 48] / 255;
        const waveMod = (Math.sin(i * 0.45 + t * 1.4) * 0.5 + 0.5) * 8;
        const tickLen = (5 + waveMod + bin * 20 * (0.4 + energy)) * (curMode === 'record' ? 0.78 : 1);
        const rStart = baseRadius + 15;
        const rEnd = rStart + tickLen;

        const x1 = cx + Math.cos(angle) * rStart;
        const y1 = cy + Math.sin(angle) * rStart;
        const x2 = cx + Math.cos(angle) * rEnd;
        const y2 = cy + Math.sin(angle) * rEnd;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        const ratio = i / tickCount;
        ctx.strokeStyle =
          ratio < 0.35
            ? 'rgba(34, 211, 238, 0.52)'
            : ratio < 0.7
            ? 'rgba(168, 85, 247, 0.52)'
            : 'rgba(245, 183, 49, 0.52)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Multi-ring layered neon cymatic ribbons
      const rings =
        curMode === 'record'
          ? [
              { color: 'rgba(34, 211, 238, 0.92)', width: 2.2, lobes: 6, phase: t * 1.15, amp: 14 * Math.max(0.45, energy), offset: 2 },
              { color: 'rgba(56, 189, 248, 0.42)', width: 5.5, lobes: 6, phase: t * 1.15, amp: 14 * Math.max(0.45, energy), offset: 2 },
              { color: 'rgba(168, 85, 247, 0.88)', width: 2.0, lobes: 7, phase: -t * 1.35 + 1.1, amp: 13 * Math.max(0.45, energy), offset: 6 },
              { color: 'rgba(232, 121, 249, 0.62)', width: 3.4, lobes: 5, phase: t * 0.95 + 2.1, amp: 11 * Math.max(0.42, energy), offset: -2 },
              { color: 'rgba(245, 183, 49, 0.82)', width: 1.8, lobes: 4, phase: -t * 0.8 + 0.6, amp: 10 * Math.max(0.4, energy), offset: -6 },
            ]
          : [
              { color: 'rgba(34, 211, 238, 0.92)', width: 2.2, lobes: 7, phase: t * 1.1, amp: 15 * Math.max(0.48, energy), offset: 2 },
              { color: 'rgba(56, 189, 248, 0.42)', width: 5.5, lobes: 7, phase: t * 1.1, amp: 15 * Math.max(0.48, energy), offset: 2 },
              { color: 'rgba(168, 85, 247, 0.88)', width: 2.0, lobes: 8, phase: -t * 1.35 + 1.2, amp: 13 * Math.max(0.48, energy), offset: 6 },
              { color: 'rgba(232, 121, 249, 0.56)', width: 3.6, lobes: 6, phase: t * 0.9 + 2.1, amp: 12 * Math.max(0.44, energy), offset: -2 },
              { color: 'rgba(245, 183, 49, 0.84)', width: 1.8, lobes: 5, phase: -t * 0.85 + 0.7, amp: 11 * Math.max(0.44, energy), offset: -5 },
            ];

      const points = 132;
      for (const ring of rings) {
        ctx.beginPath();
        for (let i = 0; i <= points; i++) {
          const theta = (i / points) * Math.PI * 2;
          const binVal = (freq[(i * 2) % 64] / 255) * 10 * energy;
          const wave =
            Math.sin(theta * ring.lobes + ring.phase) * ring.amp +
            Math.cos(theta * (ring.lobes - 2) - ring.phase * 0.7) * (ring.amp * 0.42);
          const r = baseRadius + ring.offset + wave + binVal * 0.5;
          const px = cx + Math.cos(theta) * r;
          const py = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.width;
        ctx.stroke();
      }
      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [canvasWidth, canvasHeight]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="quantum-visualizer-canvas"
      data-active={active ? 'true' : 'false'}
      style={{ width: canvasWidth, height: canvasHeight }}
      className={`block select-none max-w-full ${className}`}
    />
  );
}

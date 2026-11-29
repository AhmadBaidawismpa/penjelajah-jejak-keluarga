import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Sun, Sunrise } from 'lucide-react';

interface SchoolWalkHeroSceneProps {
  onPlayClick?: () => void;
}

export const SchoolWalkHeroScene: React.FC<SchoolWalkHeroSceneProps> = ({ onPlayClick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [morningMode, setMorningMode] = useState<'sunrise' | 'bright'>('sunrise');

  const isPlayingRef = useRef<boolean>(isPlaying);
  const morningModeRef = useRef<'sunrise' | 'bright'>(morningMode);
  const elapsedRef = useRef<number>(0);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    morningModeRef.current = morningMode;
  }, [morningMode]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 390;
    canvas.width = W;
    canvas.height = H;

    let animId = 0;
    let lastTime = performance.now();

    const clouds = [
      { x: 90, y: 48, scale: 1.0, speed: 7 },
      { x: 310, y: 36, scale: 0.78, speed: 5 },
      { x: 540, y: 60, scale: 1.15, speed: 6 },
    ];

    const birds = [
      { x: 220, y: 78, phase: 0, speed: 14 },
      { x: 255, y: 92, phase: 1.4, speed: 13 },
    ];

    const students = [
      {
        startX: 110,
        speed: 38,
        scale: 0.96,
        yBase: 324,
        phaseOffset: 0,
        isHijab: false,
        pantsColor: '#1e3a8a',
        bagColor: '#d97706',
        skin: '#f3b78b',
        hair: '#1e293b',
        longSkirt: false,
      },
      {
        startX: 215,
        speed: 38,
        scale: 1.0,
        yBase: 332,
        phaseOffset: 1.7,
        isHijab: true,
        pantsColor: '#1e3a8a',
        bagColor: '#15803d',
        skin: '#f5be95',
        hair: '#fef3c7',
        longSkirt: true,
      },
      {
        startX: 305,
        speed: 38,
        scale: 0.92,
        yBase: 318,
        phaseOffset: 3.1,
        isHijab: false,
        pantsColor: '#1e40af',
        bagColor: '#0284c7',
        skin: '#e8a87c',
        hair: '#0f172a',
        longSkirt: false,
      },
    ];

    function drawRoundedRect(
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    function drawStudent(
      c: CanvasRenderingContext2D,
      x: number,
      yFoot: number,
      scale: number,
      phase: number,
      cfg: (typeof students)[number]
    ) {
      // Gerak naik-turun alami pusat massa saat berjalan (2x frekuensi langkah)
      const bob = Math.abs(Math.sin(phase)) * 3.0;
      const hipY = yFoot - 34 * scale - bob;
      const shoulderY = hipY - 26 * scale;

      // Bayangan kontak tanah dinamis
      c.save();
      c.fillStyle = 'rgba(15, 23, 42, 0.22)';
      c.beginPath();
      c.ellipse(x, yFoot + 2, 16 * scale + bob * 0.4, 4.5 * scale, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      const drawLeg = (legPhase: number, isBack: boolean) => {
        const thighSwing = Math.sin(legPhase) * 0.48;
        // Lutut menekuk alami saat kaki terayun
        const kneeBend = Math.max(0, -Math.cos(legPhase)) * 0.68 + 0.1;
        const thighLen = 17 * scale;
        const shinLen = 17 * scale;

        const hipX = x + (isBack ? -2 : 2) * scale;
        const kneeX = hipX + Math.sin(thighSwing) * thighLen;
        const kneeY = hipY + Math.cos(thighSwing) * thighLen;

        const shinAngle = thighSwing - kneeBend;
        const ankleX = kneeX + Math.sin(shinAngle) * shinLen;
        const ankleY = kneeY + Math.cos(shinAngle) * shinLen;

        c.lineCap = 'round';
        c.lineJoin = 'round';

        // Celana / paha
        c.strokeStyle = cfg.longSkirt ? cfg.skin : isBack ? '#172554' : cfg.pantsColor;
        c.lineWidth = 6.2 * scale;
        c.beginPath();
        c.moveTo(hipX, hipY);
        c.lineTo(kneeX, kneeY);
        c.stroke();

        // Kaki bawah + kaos kaki putih
        c.strokeStyle = cfg.skin;
        c.lineWidth = 5 * scale;
        c.beginPath();
        c.moveTo(kneeX, kneeY);
        c.lineTo(ankleX, ankleY - 4 * scale);
        c.stroke();

        c.strokeStyle = '#ffffff';
        c.lineWidth = 5.2 * scale;
        c.beginPath();
        c.moveTo(ankleX, ankleY - 5 * scale);
        c.lineTo(ankleX, ankleY);
        c.stroke();

        // Sepatu sekolah gelap dengan sol putih
        c.save();
        c.translate(ankleX, ankleY);
        c.rotate(thighSwing * 0.28);
        c.fillStyle = isBack ? '#1e293b' : '#0f172a';
        drawRoundedRect(c, -4 * scale, -2.5 * scale, 12 * scale, 5 * scale, 2 * scale);
        c.fill();
        c.fillStyle = '#e2e8f0';
        c.fillRect(-3.5 * scale, 1.5 * scale, 11 * scale, 1.5 * scale);
        c.restore();
      };

      const drawArm = (armPhase: number, isBack: boolean) => {
        const shoulderSwing = Math.sin(armPhase) * 0.44;
        const elbowBend = Math.max(0.15, Math.sin(armPhase) * 0.35 + 0.25);
        const upperLen = 13 * scale;
        const foreLen = 12 * scale;

        const shX = x + (isBack ? -2 : 1) * scale;
        const elX = shX + Math.sin(shoulderSwing) * upperLen;
        const elY = shoulderY + Math.cos(shoulderSwing) * upperLen;
        const handX = elX + Math.sin(shoulderSwing + elbowBend) * foreLen;
        const handY = elY + Math.cos(shoulderSwing + elbowBend) * foreLen;

        c.lineCap = 'round';
        // Lengan baju putih SMP
        c.strokeStyle = isBack ? '#e2e8f0' : '#ffffff';
        c.lineWidth = 5.6 * scale;
        c.beginPath();
        c.moveTo(shX, shoulderY);
        c.lineTo(elX, elY);
        c.stroke();

        // Lengan bawah & tangan
        c.strokeStyle = cfg.skin;
        c.lineWidth = 4.4 * scale;
        c.beginPath();
        c.moveTo(elX, elY);
        c.lineTo(handX, handY);
        c.stroke();
      };

      // 1. Lengan & kaki belakang
      drawArm(phase + Math.PI, true);
      drawLeg(phase + Math.PI, true);

      // 2. Tas ransel sekolah di punggung (berayun lembut sesuai langkah)
      const bagBob = Math.sin(phase * 2) * 1.1;
      c.save();
      c.fillStyle = cfg.bagColor;
      drawRoundedRect(
        c,
        x - 16 * scale,
        shoulderY + 1 * scale + bagBob,
        12 * scale,
        21 * scale,
        4 * scale
      );
      c.fill();
      c.strokeStyle = 'rgba(15,23,42,0.2)';
      c.lineWidth = 1;
      c.stroke();
      // Saku tas
      c.fillStyle = 'rgba(255,255,255,0.22)';
      drawRoundedRect(
        c,
        x - 15 * scale,
        shoulderY + 11 * scale + bagBob,
        8 * scale,
        8 * scale,
        2 * scale
      );
      c.fill();
      c.restore();

      // 3. Kaki depan
      drawLeg(phase, false);

      // 4. Badan seragam SMP (atasan putih + bawahan biru dongker)
      c.save();
      c.fillStyle = cfg.pantsColor;
      if (cfg.longSkirt) {
        c.beginPath();
        c.moveTo(x - 8 * scale, hipY - 2 * scale);
        c.lineTo(x + 9 * scale, hipY - 2 * scale);
        c.lineTo(x + 12 * scale + Math.sin(phase) * 3, yFoot - 6 * scale);
        c.lineTo(x - 11 * scale - Math.sin(phase) * 3, yFoot - 6 * scale);
        c.closePath();
        c.fill();
      } else {
        drawRoundedRect(c, x - 8 * scale, hipY - 2 * scale, 16 * scale, 10 * scale, 3 * scale);
        c.fill();
      }

      // Kemeja putih semi-3D dengan gradasi lembut
      const shirtGrad = c.createLinearGradient(x - 9 * scale, shoulderY, x + 9 * scale, hipY);
      shirtGrad.addColorStop(0, '#ffffff');
      shirtGrad.addColorStop(1, '#e2e8f0');
      c.fillStyle = shirtGrad;
      drawRoundedRect(c, x - 8.5 * scale, shoulderY - 3 * scale, 17 * scale, 28 * scale, 5 * scale);
      c.fill();
      c.strokeStyle = '#cbd5e1';
      c.lineWidth = 1;
      c.stroke();

      // Dasi biru SMP
      c.fillStyle = '#1d4ed8';
      c.beginPath();
      c.moveTo(x + 2 * scale, shoulderY);
      c.lineTo(x + 5 * scale, shoulderY + 13 * scale);
      c.lineTo(x + 2.5 * scale, shoulderY + 16 * scale);
      c.lineTo(x, shoulderY + 13 * scale);
      c.closePath();
      c.fill();
      c.restore();

      // 5. Kepala & wajah ramah
      const headY = shoulderY - 12 * scale;
      c.save();
      if (cfg.isHijab) {
        c.fillStyle = '#fef9c3';
        c.beginPath();
        c.arc(x, headY, 12.2 * scale, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(x - 11 * scale, headY + 2 * scale);
        c.quadraticCurveTo(x, shoulderY + 12 * scale, x + 11 * scale, headY + 3 * scale);
        c.lineTo(x + 8 * scale, shoulderY + 4 * scale);
        c.lineTo(x - 9 * scale, shoulderY + 4 * scale);
        c.closePath();
        c.fill();
        c.strokeStyle = '#eab308';
        c.lineWidth = 1;
        c.stroke();
      }

      // Wajah menghadap kanan (arah sekolah)
      c.fillStyle = cfg.skin;
      c.beginPath();
      c.arc(x + 1.5 * scale, headY, 9.5 * scale, 0, Math.PI * 2);
      c.fill();

      if (!cfg.isHijab) {
        c.fillStyle = cfg.hair;
        c.beginPath();
        c.arc(x, headY - 2 * scale, 9.8 * scale, Math.PI * 0.9, Math.PI * 2.08);
        c.fill();
      }

      // Mata & senyum cerah
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(x + 5.5 * scale, headY - 1 * scale, 1.4 * scale, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#9a3412';
      c.lineWidth = 1.3 * scale;
      c.beginPath();
      c.arc(x + 5 * scale, headY + 2.2 * scale, 2.8 * scale, 0.1, Math.PI * 0.85);
      c.stroke();
      c.restore();

      // 6. Lengan depan
      drawArm(phase, false);
    }

    function renderFrame(dt: number) {
      if (!ctx) return;
      if (isPlayingRef.current) {
        elapsedRef.current += dt;
      }
      const elapsed = elapsedRef.current;
      const mode = morningModeRef.current;

      // 1. Langit & Matahari Pagi Pegunungan Argopuro
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.72);
      if (mode === 'sunrise') {
        skyGrad.addColorStop(0, '#bae6fd');
        skyGrad.addColorStop(0.55, '#fef3c7');
        skyGrad.addColorStop(1, '#dcfce7');
      } else {
        skyGrad.addColorStop(0, '#7dd3fc');
        skyGrad.addColorStop(0.6, '#e0f2fe');
        skyGrad.addColorStop(1, '#ecfdf5');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Matahari hangat semi-3D bersinar lembut
      const sunX = 115;
      const sunY = mode === 'sunrise' ? 112 : 76;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 72);
      sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      sunGlow.addColorStop(0.45, 'rgba(253, 224, 71, 0.35)');
      sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
      ctx.fill();

      // Awan bergerak pelan
      clouds.forEach((cl) => {
        const cx = ((cl.x + elapsed * cl.speed) % (W + 140)) - 70;
        ctx.save();
        ctx.translate(cx, cl.y);
        ctx.scale(cl.scale, cl.scale);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.arc(18, -4, 20, 0, Math.PI * 2);
        ctx.arc(38, 1, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Burung pagi terbang
      birds.forEach((b) => {
        const bx = ((b.x + elapsed * b.speed) % (W + 80)) - 40;
        const wing = Math.sin(elapsed * 5 + b.phase) * 4;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx - 7, b.y + wing);
        ctx.quadraticCurveTo(bx - 3, b.y - 4, bx, b.y);
        ctx.quadraticCurveTo(bx + 3, b.y - 4, bx + 7, b.y + wing);
        ctx.stroke();
      });

      // 2. Pegunungan Argopuro Berlapis Semi-3D
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.moveTo(0, 235);
      ctx.lineTo(130, 148);
      ctx.lineTo(275, 198);
      ctx.lineTo(425, 92);
      ctx.lineTo(595, 195);
      ctx.lineTo(W, 160);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(21, 128, 61, 0.25)';
      ctx.beginPath();
      ctx.moveTo(425, 92);
      ctx.lineTo(595, 195);
      ctx.lineTo(445, 225);
      ctx.closePath();
      ctx.fill();

      // Perbukitan kebun kopi & karet Karangharjo
      const hillGrad = ctx.createLinearGradient(0, 195, 0, 290);
      hillGrad.addColorStop(0, '#4ade80');
      hillGrad.addColorStop(1, '#16a34a');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, 225);
      ctx.quadraticCurveTo(170, 185, 340, 228);
      ctx.quadraticCurveTo(510, 260, W, 208);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Garis terasering kebun lereng
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.25)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(20, 238 + i * 14);
        ctx.quadraticCurveTo(175, 212 + i * 14, 310, 245 + i * 12);
        ctx.stroke();
      }

      // 3. Gedung Sekolah SMP AL FALAH di sebelah kanan tujuan perjalanan
      ctx.save();
      const sx = 505;
      const sy = 192;
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(sx, sy + 24, 148, 64);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(sx + 148, sy + 24);
      ctx.lineTo(sx + 165, sy + 32);
      ctx.lineTo(sx + 165, sy + 88);
      ctx.lineTo(sx + 148, sy + 88);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy + 26);
      ctx.lineTo(sx + 74, sy);
      ctx.lineTo(sx + 162, sy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.moveTo(sx + 74, sy);
      ctx.lineTo(sx + 162, sy + 26);
      ctx.lineTo(sx + 168, sy + 32);
      ctx.lineTo(sx + 148, sy + 26);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx + 62, sy + 52, 24, 36);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx + 18, sy + 48, 28, 20);
      ctx.fillRect(sx + 102, sy + 48, 28, 20);

      ctx.fillStyle = '#14532d';
      drawRoundedRect(ctx, sx + 22, sy + 29, 104, 15, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SMP AL FALAH SILO', sx + 74, sy + 39.5);
      ctx.textAlign = 'left';

      // Tiang bendera Merah Putih berkibar lembut
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 88);
      ctx.lineTo(sx - 18, sy + 10);
      ctx.stroke();

      const wave = Math.sin(elapsed * 4.2) * 2.2;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 12);
      ctx.quadraticCurveTo(sx - 4, sy + 10 + wave, sx + 8, sy + 13 - wave);
      ctx.lineTo(sx + 8, sy + 20 - wave);
      ctx.quadraticCurveTo(sx - 4, sy + 18 + wave, sx - 18, sy + 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 20);
      ctx.quadraticCurveTo(sx - 4, sy + 18 + wave, sx + 8, sy + 20 - wave);
      ctx.lineTo(sx + 8, sy + 27 - wave);
      ctx.quadraticCurveTo(sx - 4, sy + 25 + wave, sx - 18, sy + 27);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Rumah warga Karangharjo di kiri
      ctx.save();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(36, 232, 76, 44);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(28, 234);
      ctx.lineTo(74, 206);
      ctx.lineTo(120, 234);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(64, 250, 18, 26);
      ctx.restore();

      // 4. Jalan Desa Menuju Sekolah
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 278, W, H - 278);

      const roadGrad = ctx.createLinearGradient(0, 280, 0, H);
      roadGrad.addColorStop(0, '#fcd34d');
      roadGrad.addColorStop(0.5, '#d97706');
      roadGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = roadGrad;
      ctx.beginPath();
      ctx.moveTo(0, 294);
      ctx.quadraticCurveTo(260, 286, 515, 276);
      ctx.lineTo(W, 276);
      ctx.lineTo(W, 355);
      ctx.quadraticCurveTo(320, 368, 0, 362);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 291);
      ctx.quadraticCurveTo(230, 284, 465, 276);
      ctx.stroke();
      for (let px = 18; px < 460; px += 44) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(px, 281 - px * 0.025, 4, 18);
      }

      // Pohon kopi rindang bergoyang tertiup angin pagi
      const trees = [
        { x: 155, y: 274, r: 22 },
        { x: 385, y: 268, r: 24 },
      ];
      trees.forEach((tr, idx) => {
        const sway = Math.sin(elapsed * 1.8 + idx) * 2.2;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tr.x - 4, tr.y - 16, 8, 22);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(tr.x + sway, tr.y - 26, tr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(tr.x - 6 + sway, tr.y - 32, tr.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      });

      // 5. Anak-anak SMP Al Falah berjalan realistis berangkat ke sekolah
      students.forEach((st) => {
        const travelSpan = 560;
        const rawX = ((st.startX + elapsed * st.speed) % travelSpan) - 45;
        const walkPhase = elapsed * 4.1 + st.phaseOffset;
        drawStudent(ctx, rawX, st.yBase, st.scale, walkPhase, st);
      });

      // Label suasana lokal di sudut kiri bawah
      ctx.fillStyle = 'rgba(20, 83, 45, 0.86)';
      drawRoundedRect(ctx, 14, H - 36, 290, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 11px sans-serif';
      ctx.fillText('Pagi di Desa Karangharjo · Menuju SMP Al Falah Silo', 24, H - 20);
    }

    function loop(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt);
      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="relative w-full h-full min-h-[260px] bg-emerald-950 flex flex-col justify-between">
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover block"
        role="img"
        aria-label="Animasi interaktif anak-anak SMP Al Falah berjalan berangkat ke sekolah di Desa Karangharjo berlatar Pegunungan Argopuro"
      />

      {/* Kontrol ringkas di sudut bawah kanan kanvas */}
      <div className="absolute bottom-3 right-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onPlayClick?.();
            setMorningMode((m) => (m === 'sunrise' ? 'bright' : 'sunrise'));
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-900 border border-slate-200 hover:bg-white shadow-xs min-h-[34px]"
          title="Ubah suasana cahaya pagi"
        >
          {morningMode === 'sunrise' ? (
            <>
              <Sunrise className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Fajar</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>Cerah</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onPlayClick?.();
            setIsPlaying((p) => !p);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-900 border border-slate-200 hover:bg-white shadow-xs min-h-[34px]"
          aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Jeda</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Gerak</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

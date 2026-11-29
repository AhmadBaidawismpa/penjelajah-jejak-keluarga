// Utilitas efek suara WebAudio ringan (tanpa file audio eksternal) dan konfeti aksesibel

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(type: 'click' | 'success' | 'record' | 'error' | 'complete', muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number, oscType: OscillatorType = 'sine', vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(vol, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    if (type === 'click') {
      playNote(520, 0, 0.06, 'sine', 0.05);
    } else if (type === 'record') {
      playNote(587.33, 0, 0.09, 'triangle', 0.07);
      playNote(880, 0.08, 0.14, 'triangle', 0.07);
    } else if (type === 'success') {
      playNote(523.25, 0, 0.1, 'sine', 0.07);
      playNote(659.25, 0.08, 0.1, 'sine', 0.07);
      playNote(783.99, 0.16, 0.18, 'sine', 0.08);
    } else if (type === 'error') {
      playNote(260, 0, 0.12, 'sawtooth', 0.04);
      playNote(210, 0.1, 0.15, 'sawtooth', 0.04);
    } else if (type === 'complete') {
      playNote(523.25, 0, 0.11, 'triangle', 0.08);
      playNote(659.25, 0.09, 0.11, 'triangle', 0.08);
      playNote(783.99, 0.18, 0.11, 'triangle', 0.08);
      playNote(1046.5, 0.27, 0.28, 'triangle', 0.09);
    }
  } catch {
    // Abaikan jika browser memblokir WebAudio
  }
}

export function launchConfetti(): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const colors = ['#15803d', '#d97706', '#0284c7', '#16a34a', '#f59e0b'];
  const particles = Array.from({ length: 55 }, () => ({
    x: Math.random() * canvas.width,
    y: -10 - Math.random() * 60,
    vx: (Math.random() - 0.5) * 4.5,
    vy: 2.5 + Math.random() * 4,
    size: 5 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.2,
  }));

  let frame = 0;
  const maxFrames = 95;

  function draw() {
    if (!ctx) return;
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vRot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - frame / maxFrames);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }
    if (frame < maxFrames) {
      requestAnimationFrame(draw);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(draw);
}

// Procedural Web Audio API sound synthesizer — zero external audio files.

let audioCtx = null;
let lastBumpTime = 0;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

// Escalating pitch multipliers for rapid chain merges within 1 second
const COMBO_PITCH_STEPS = [1.0, 1.15, 1.3, 1.45, 1.62, 1.8];

// Warm pentatonic base frequencies for marimba tone variety across cube tiers
const MARIMBA_SCALE = [
  293.66, // D4 (2)
  329.63, // E4 (4)
  392.0,  // G4 (8)
  440.0,  // A4 (16)
  523.25, // C5 (32)
  587.33, // D5 (64)
  659.25, // E5 (128)
  783.99, // G5 (256)
  880.0,  // A5 (512)
  1046.5, // C6 (1024)
  1174.66 // D6 (2048)
];

export function playMergeSound(comboCount = 1, mergedValue = 4, muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tier = Math.max(0, Math.min(MARIMBA_SCALE.length - 1, Math.round(Math.log2(Math.max(2, mergedValue))) - 1));
  const comboIdx = Math.max(0, Math.min(COMBO_PITCH_STEPS.length - 1, comboCount - 1));
  const pitchMult = COMBO_PITCH_STEPS[comboIdx];
  const baseFreq = Math.min(1800, MARIMBA_SCALE[tier] * pitchMult);

  // Master envelope for clean, click-free wooden marimba tone
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.28, now + 0.008);
  master.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
  master.connect(ctx.destination);

  // Fundamental warm sine
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(baseFreq * 0.94, now);
  osc1.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.025);
  osc1.connect(master);
  osc1.start(now);
  osc1.stop(now + 0.36);

  // Wooden marimba harmonic (2x octave + subtle 4x overtone)
  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.11, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  overtoneGain.connect(ctx.destination);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(baseFreq * 2.0, now);
  osc2.connect(overtoneGain);
  osc2.start(now);
  osc2.stop(now + 0.16);

  // Crisp soft pop percussive attack
  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.16, now);
  popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
  popGain.connect(ctx.destination);

  const popOsc = ctx.createOscillator();
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(baseFreq * 1.4, now);
  popOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.03);
  popOsc.connect(popGain);
  popOsc.start(now);
  popOsc.stop(now + 0.035);
}

export function playShootSound(muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.13, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.065);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playBumpSound(impactSpeed = 4, muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const nowMs = performance.now();
  if (nowMs - lastBumpTime < 55) return;
  lastBumpTime = nowMs;

  const intensity = Math.max(0.04, Math.min(0.16, impactSpeed * 0.012));
  const now = ctx.currentTime;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(intensity, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190 + Math.random() * 55, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.04);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.05);
}

export function playMagnetSound(muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.28);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.34);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(510, now);
  osc2.frequency.exponentialRampToValueAtTime(1470, now + 0.28);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.07, now);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc2.connect(g2);
  g2.connect(ctx.destination);
  osc2.start(now);
  osc2.stop(now + 0.3);
}

export function playBombSound(muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Punchy low sub-thump
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.32, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  subGain.connect(ctx.destination);

  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(175, now);
  sub.frequency.exponentialRampToValueAtTime(42, now + 0.24);
  sub.connect(subGain);
  sub.start(now);
  sub.stop(now + 0.28);

  // Filtered burst noise pop
  const bufferSize = Math.floor(ctx.sampleRate * 0.18);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.frequency.exponentialRampToValueAtTime(240, now + 0.18);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.24, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
}

export function playGoalSound(muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  const now = ctx.currentTime;

  notes.forEach((freq, i) => {
    const t = now + i * 0.08;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.34);
  });
}

export function playGameOverSound(muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [440, 392, 329.63, 261.63];
  const now = ctx.currentTime;

  notes.forEach((freq, i) => {
    const t = now + i * 0.11;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.35);
  });
}

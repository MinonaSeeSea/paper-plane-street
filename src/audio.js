let ctx = null;
let muted = false;

try {
  muted = localStorage.getItem("plane-muted") === "1";
} catch {
  muted = false;
}

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = next;
  try {
    localStorage.setItem("plane-muted", next ? "1" : "0");
  } catch {
    /* private mode */
  }
}

export function resumeAudio() {
  const audio = context();
  if (audio && audio.state === "suspended") audio.resume();
}

function context() {
  if (muted) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, duration, type, gain, slide) {
  const audio = context();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), audio.currentTime + duration);
  amp.gain.setValueAtTime(gain, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration + 0.02);
}

export function sfxThrow() {
  const audio = context();
  if (!audio) return;
  const length = Math.floor(audio.sampleRate * 0.18);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(900, audio.currentTime);
  filter.frequency.exponentialRampToValueAtTime(380, audio.currentTime + 0.18);
  const amp = audio.createGain();
  amp.gain.setValueAtTime(0.07, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(audio.destination);
  source.start();
  tone(520, 0.09, "triangle", 0.03, 240);
}

export function sfxBounce(index) {
  tone(210 - index * 24, 0.12, "sine", 0.07, 78);
}

export function sfxBonk() {
  tone(140, 0.08, "square", 0.03, 70);
}

export function sfxSuccess() {
  tone(523, 0.1, "sine", 0.05);
  window.setTimeout(() => tone(659, 0.12, "sine", 0.05), 90);
  window.setTimeout(() => tone(784, 0.18, "sine", 0.045), 180);
}

export function sfxJoke() {
  tone(392, 0.08, "triangle", 0.045, 330);
  window.setTimeout(() => tone(294, 0.14, "triangle", 0.04, 220), 100);
}

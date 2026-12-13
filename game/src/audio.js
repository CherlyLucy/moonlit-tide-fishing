// Moonlit Tide — every sound is synthesised with WebAudio: lapping water,
// the cast's whistle, bobber plips, reel clicks under load, splash fights
// and a small harbour-bell jingle for a landed fish. No audio files.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambient = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWater();
    return true;
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
  noiseBuffer(seconds = 1) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  startWater() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
    this.ambient = { src, lfo };
  }
  tone(freq, dur, { type = 'sine', vol = 0.16, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur, { freq = 900, vol = 0.14, delay = 0, type = 'bandpass' } = {}) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(Math.max(0.2, dur));
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }
  cast() { this.noise(0.45, { freq: 1600, vol: 0.07 }); this.tone(620, 0.4, { type: 'sine', vol: 0.04, slide: 500 }); }
  splash(big = false) {
    this.noise(big ? 0.7 : 0.35, { freq: big ? 700 : 1100, vol: big ? 0.22 : 0.12, type: 'lowpass' });
    this.tone(big ? 180 : 320, 0.25, { vol: 0.07, slide: -120 });
  }
  plip() { this.tone(880, 0.12, { vol: 0.08, slide: -420 }); }
  bite() { this.tone(1180, 0.14, { type: 'triangle', vol: 0.16 }); this.tone(1560, 0.2, { type: 'triangle', vol: 0.14, delay: 0.09 }); this.splash(false); }
  hook() { this.noise(0.18, { freq: 2200, vol: 0.1 }); this.tone(440, 0.18, { type: 'triangle', vol: 0.12, slide: 260 }); }
  reelClick(tension) { this.noise(0.03, { freq: 2600 + tension * 14, vol: 0.045 }); }
  strain() { this.tone(190, 0.16, { type: 'sawtooth', vol: 0.035, slide: 60 }); }
  snap() { this.noise(0.12, { freq: 3400, vol: 0.2 }); this.tone(1500, 0.3, { vol: 0.1, slide: -1100 }); }
  escape() { this.splash(false); this.tone(520, 0.35, { vol: 0.08, slide: -260 }); }
  catchJingle(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.13, delay: i * 0.11 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => this.tone(f, 0.7, { type: 'sine', vol: 0.11, delay: 0.46 + i * 0.13 }));
    this.splash(true);
  }
  coin() { this.tone(1320, 0.1, { type: 'square', vol: 0.05 }); this.tone(1760, 0.18, { type: 'square', vol: 0.045, delay: 0.07 }); }
  bell() { this.tone(784, 1.4, { type: 'sine', vol: 0.12 }); this.tone(1175, 1.1, { type: 'sine', vol: 0.05 }); }
  ui() { this.tone(740, 0.07, { type: 'triangle', vol: 0.06 }); }
  denied() { this.tone(220, 0.16, { type: 'triangle', vol: 0.09, slide: -60 }); }
}

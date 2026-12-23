class SpaceAmbience {
  constructor(opts = {}) {
    this.opts = Object.assign({ volume: 0.5, hum: 0.6, blips: 0.5, blipRate: 0.5 }, opts);
    this.ctx = null;
    this.running = false;
    this._timer = null;
    this.onBlip = null;
  }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = (this.ctx = new AC());

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(4.5, 2.2);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);

    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.37;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const dlp = ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 2400;
    this.delay.connect(dlp).connect(fb).connect(this.delay);
    const dOut = ctx.createGain();
    dOut.gain.value = 0.5;
    dlp.connect(dOut);
    dOut.connect(this.master);
    dOut.connect(this.reverb);

    this.humBus = ctx.createGain();
    this.humBus.gain.value = this.opts.hum;
    this.humBus.connect(this.master);
    this.humBus.connect(this.reverb);

    this.blipBus = ctx.createGain();
    this.blipBus.gain.value = this.opts.blips;
    this.blipBus.connect(this.master);
    this.blipBus.connect(this.delay);
    this.blipBus.connect(this.reverb);

    this._drone();
    this._air();
  }

  _impulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  _lfo(freq, depth, target) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start();
  }

  _drone() {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    lp.Q.value = 2;
    this._lfo(0.04, 160, lp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.22;
    this._lfo(0.07, 0.06, g.gain);
    [
      [55, 'sawtooth', 0.35],
      [55.35, 'sawtooth', 0.35],
      [82.4, 'triangle', 0.3],
      [110.2, 'sine', 0.25],
      [41.2, 'sine', 0.5],
    ].forEach(([f, type, v]) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      og.gain.value = v;
      o.connect(og).connect(lp);
      o.start();
    });
    lp.connect(g).connect(this.humBus);
  }

  _air() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    bp.Q.value = 0.6;
    this._lfo(0.03, 250, bp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.35;
    this._lfo(0.09, 0.12, g.gain);
    src.connect(bp).connect(g).connect(this.humBus);
    src.start();
  }

  _tone(t, freq, dur, vol, type = 'sine', fm = 0) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (fm) {
      const m = ctx.createOscillator();
      const mg = ctx.createGain();
      m.frequency.value = fm;
      mg.gain.value = freq * 0.04;
      m.connect(mg).connect(o.frequency);
      m.start(t);
      m.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.blipBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _blip() {
    const t = this.ctx.currentTime + 0.02;
    const notes = [659, 880, 988, 1175, 1319, 1568, 1760, 2093];
    const pick = () => notes[Math.floor(Math.random() * notes.length)];
    const r = Math.random();
    let kind;
    if (r < 0.45) {
      kind = 'ping';
      this._tone(t, pick(), 0.6, 0.12);
    } else if (r < 0.75) {
      kind = 'datos';
      const n = 3 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) this._tone(t + i * 0.065, pick() * 1.5, 0.05, 0.035, 'square');
    } else if (r < 0.92) {
      kind = 'radio';
      this._tone(t, pick() * 0.75, 0.5, 0.06, 'sine', 18 + Math.random() * 20);
    } else {
      kind = 'doble';
      const f = pick();
      this._tone(t, f, 0.25, 0.1);
      this._tone(t + 0.16, f * 1.5, 0.45, 0.08);
    }
    if (this.onBlip) this.onBlip(kind);
  }

  _schedule() {
    if (!this.running) return;
    const rate = this.opts.blipRate;
    const base = 7 - rate * 6.2;
    const wait = base * (0.5 + Math.random());
    this._timer = setTimeout(() => {
      if (!this.running) return;
      this._blip();
      this._schedule();
    }, wait * 1000);
  }

  _ramp(param, value, time = 0.4) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + time);
  }

  async start() {
    if (this.running) return;
    if (!this.ctx) this._init();
    await this.ctx.resume();
    this.running = true;
    this._ramp(this.master.gain, this.opts.volume, 2.5);
    this._schedule();
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    clearTimeout(this._timer);
    this._ramp(this.master.gain, 0, 1.5);
    setTimeout(() => { if (!this.running && this.ctx) this.ctx.suspend(); }, 1700);
  }

  toggle() { return this.running ? (this.stop(), false) : (this.start(), true); }

  setVolume(v) { this.opts.volume = v; if (this.running) this._ramp(this.master.gain, v); }
  setHum(v) { this.opts.hum = v; if (this.ctx) this._ramp(this.humBus.gain, v); }
  setBlips(v) { this.opts.blips = v; if (this.ctx) this._ramp(this.blipBus.gain, v); }
  setBlipRate(v) { this.opts.blipRate = v; }
}

if (typeof module !== 'undefined') module.exports = SpaceAmbience;
if (typeof window !== 'undefined') window.SpaceAmbience = SpaceAmbience;

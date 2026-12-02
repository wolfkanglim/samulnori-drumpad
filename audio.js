/* Web Audio 기반 국악 타악기 합성 + 이펙트 엔진 */
/* 패드 점등 시간을 음원 길이에 맞추기 위한 지속 시간(초) */
const SOUND_DURATIONS = {
  gwangHigh: 0.65, gwangLow: 0.6, gwangMute: 0.14, gwangRoll: 0.34,
  jingBig: 3.2, jingShort: 0.22, jingSmall: 1.4, jingShake: 0.54,
  jangguHead: 0.24, jangguTail: 0.06, jangguBoth: 0.24, jangguRoll: 0.5,
  bukStrong: 0.62, bukSoft: 0.5, bukSmall: 0.42, bukRoll: 0.72
};

class DrumAudio {
  constructor() {
    this.ctx = null;
    this.samples = new Map();
    this.volume = 0.75;
    this.fx = { reverb: false, delay: false, amount: 0.4 };
  }

  /* 업로드 음원은 버퍼 길이, 합성음은 미리 정의된 길이를 사용 */
  durationOf(id) {
    const buffer = this.samples.get(id);
    if (buffer) return buffer.duration;
    return SOUND_DURATIONS[id] || 0.25;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      alert('이 브라우저는 Web Audio API를 지원하지 않습니다.');
      return;
    }
    const ctx = this.ctx = new AC();

    this.input = ctx.createGain();
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;

    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -6;
    this.limiter.knee.value = 6;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.15;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.9;
    this.input.connect(this.dryGain).connect(this.master);

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.makeImpulse(1.9, 2.6);
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0;
    this.input.connect(this.convolver).connect(this.reverbGain).connect(this.master);

    this.delay = ctx.createDelay(1.2);
    this.delay.delayTime.value = 0.23;
    this.feedback = ctx.createGain();
    this.feedback.gain.value = 0.32;
    this.delayGain = ctx.createGain();
    this.delayGain.gain.value = 0;
    this.input.connect(this.delay);
    this.delay.connect(this.feedback).connect(this.delay);
    this.delay.connect(this.delayGain).connect(this.master);

    this.metroGain = ctx.createGain();
    this.metroGain.gain.value = 0.55;
    this.metroGain.connect(this.master);

    this.master.connect(this.limiter).connect(ctx.destination);
    this.noiseBuffer = this.makeNoise(2);
    this.applyFx();
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  makeNoise(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx) this.master.gain.setTargetAtTime(this.volume, this.now, 0.02);
  }

  setEffects(partial) {
    Object.assign(this.fx, partial);
    this.applyFx();
  }

  applyFx() {
    if (!this.ctx) return;
    const amt = this.fx.amount;
    this.reverbGain.gain.setTargetAtTime(this.fx.reverb ? amt * 0.7 : 0, this.now, 0.03);
    this.delayGain.gain.setTargetAtTime(this.fx.delay ? amt * 0.6 : 0, this.now, 0.03);
  }

  async loadSample(key, arrayBuffer) {
    this.init();
    const buffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    this.samples.set(key, buffer);
    return buffer;
  }

  removeSample(key) { this.samples.delete(key); }
  hasSample(key) { return this.samples.has(key); }

  /* ---------- 기본 음원 단위 ---------- */
  tone(type, freq, endFreq, t, dur, gain, opt = {}) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
    }
    const attack = opt.attack ?? 0.002;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    let out = env;
    if (opt.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opt.filter;
      f.frequency.value = opt.filterFreq || 1000;
      f.Q.value = opt.q || 1;
      env.connect(f);
      out = f;
    }
    out.connect(opt.dest || this.input);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(t, dur, gain, opt = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = opt.filter || 'highpass';
    f.frequency.value = opt.freq || 6000;
    f.Q.value = opt.q || 1;
    const env = ctx.createGain();
    const attack = opt.attack ?? 0.001;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(env).connect(opt.dest || this.input);
    src.start(t, Math.random() * 1.4, dur + 0.05);
    src.stop(t + dur + 0.06);
  }

  metal(t, base, dur, gain, opt = {}) {
    const ctx = this.ctx;
    const ratios = opt.ratios || [1, 1.34, 1.72, 2.11, 2.53, 2.97];
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = opt.freq || base * 4;
    bp.Q.value = opt.q || 1.1;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + (opt.attack ?? 0.002));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    bp.connect(env).connect(this.input);
    ratios.forEach((r, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = base * r;
      const g = ctx.createGain();
      g.gain.value = 1 / (i + 1.7);
      osc.connect(g).connect(bp);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  membrane(t, base, end, dur, gain, noiseFreq) {
    this.tone('sine', base, end, t, dur, gain);
    this.noise(t, Math.min(0.06, dur * 0.25), gain * 0.22, { filter: 'bandpass', freq: noiseFreq || 600 });
  }

  playSample(key, t, velocity) {
    const buffer = this.samples.get(key);
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.value = Math.max(0.05, velocity);
    src.connect(g).connect(this.input);
    src.start(t);
  }

  playClick(t, accent) {
    if (!this.ctx) return;
    this.tone('sine', accent ? 1500 : 1000, accent ? 1200 : 850, t, 0.06, accent ? 0.6 : 0.35, { dest: this.metroGain });
    this.noise(t, 0.03, accent ? 0.15 : 0.08, { freq: 5000, dest: this.metroGain });
  }

  /* ---------- 꽹과리 · 징 · 장구 · 북: 각 4가지 연주법 ---------- */
  trigger(id, when = 0, velocity = 1) {
    this.resume();
    if (!this.ctx) return;
    const t = when > this.now ? when : this.now + 0.001;
    const v = Math.max(0.1, Math.min(1.2, velocity));

    if (this.samples.has(id)) {
      this.playSample(id, t, v);
      return;
    }

    switch (id) {
      /* 꽹과리: 높음 / 낮음 / 막음 / 연타 */
      case 'gwangHigh':
        this.metal(t, 660, 0.65, 0.5 * v, { freq: 3600, q: 1.2, attack: 0.001 });
        break;
      case 'gwangLow':
        this.metal(t, 520, 0.6, 0.48 * v, { freq: 2900, q: 1.2, attack: 0.001 });
        break;
      case 'gwangMute':
        this.metal(t, 610, 0.14, 0.46 * v, { freq: 3400, q: 1.5, attack: 0.001 });
        break;
      case 'gwangRoll':
        for (let i = 0; i < 5; i++) this.trigger('gwangMute', t + i * 0.048, v * (i === 4 ? 1 : 0.8));
        break;

      /* 징: 큰울림 / 짧음 / 소징 / 흔들기 */
      case 'jingBig':
        this.metal(t, 180, 3.2, 0.45 * v, { freq: 640, q: 0.7, attack: 0.02, ratios: [1, 1.44, 1.87, 2.42, 3.19] });
        break;
      case 'jingShort':
        this.metal(t, 250, 0.22, 0.5 * v, { freq: 1000, q: 1.2, attack: 0.001, ratios: [1, 1.41, 1.86, 2.4] });
        break;
      case 'jingSmall':
        this.metal(t, 320, 1.4, 0.38 * v, { freq: 1150, q: 1, attack: 0.008, ratios: [1, 1.38, 1.91, 2.44, 3.07] });
        break;
      case 'jingShake':
        for (let i = 0; i < 6; i++) {
          this.metal(t + i * 0.075, 300 + (i % 2) * 24, 0.16, 0.2 * v, { freq: 1100, q: 1.4, attack: 0.003 });
        }
        break;

      /* 장구: 머리 / 꼬리 / 동시 / 연타 */
      case 'jangguHead':
        this.membrane(t, 175, 95, 0.24, 0.85 * v, 600);
        break;
      case 'jangguTail':
        this.noise(t, 0.06, 0.42 * v, { filter: 'bandpass', freq: 2600, q: 1.4 });
        this.tone('triangle', 1250, 900, t, 0.05, 0.16 * v);
        break;
      case 'jangguBoth':
        this.membrane(t, 175, 95, 0.24, 0.8 * v, 600);
        this.noise(t, 0.07, 0.38 * v, { filter: 'bandpass', freq: 2600, q: 1.4 });
        this.tone('triangle', 1250, 900, t, 0.05, 0.14 * v);
        break;
      case 'jangguRoll':
        for (let i = 0; i < 6; i++) {
          this.trigger(i % 2 === 0 ? 'jangguHead' : 'jangguTail', t + i * 0.052, v * (i === 5 ? 1 : 0.75));
        }
        break;

      /* 북: 강타 / 약타 / 작은북 / 연타 */
      case 'bukStrong':
        this.membrane(t, 100, 52, 0.62, 1.05 * v, 450);
        break;
      case 'bukSoft':
        this.membrane(t, 95, 58, 0.5, 0.55 * v, 400);
        break;
      case 'bukSmall':
        this.membrane(t, 145, 82, 0.42, 0.9 * v, 650);
        break;
      case 'bukRoll':
        for (let i = 0; i < 5; i++) this.trigger('bukSmall', t + i * 0.075, v * (i === 4 ? 1 : 0.72));
        break;

      default:
        this.tone('sine', 700, 500, t, 0.08, 0.3 * v);
    }
  }
}

class ParticleSystem {
  constructor() { this.parts = []; this.kind = 'dust'; this.colors = ['#fff']; this.W = 0; this.H = 0; }

  init(config, W, H) {
    this.W = W; this.H = H;
    if (!config) { this.parts = []; return; }
    this.kind = config.kind || 'dust';
    this.colors = config.colors && config.colors.length ? config.colors : ['#fff'];
    const n = config.count || 12;
    this.parts = [];
    for (let i = 0; i < n; i++) this.parts.push(this._spawn(Math.random() * H));
  }

  _rand(a, b) { return a + Math.random() * (b - a); }
  _color() { return this.colors[Math.floor(Math.random() * this.colors.length)]; }

  _spawn(y) {
    const W = this.W, H = this.H;
    const p = {
      x: Math.random() * W,
      y: (y === undefined) ? Math.random() * H : y,
      vy: 0, vx: 0,
      size: 2 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 1.5,
      color: this._color(),
      sway: 0.5 + Math.random() * 1.5
    };
    switch (this.kind) {
      case 'dust':    p.vx = this._rand(-4, 4);  p.vy = this._rand(-3, 3); break;
      case 'spores':  p.vx = this._rand(-6, 6);  p.vy = this._rand(-14, -6); break;
      case 'petals':  p.vx = 0; p.vy = this._rand(20, 40); p.size = 3 + Math.random() * 3; break;
      case 'leaves':  p.vx = this._rand(8, 20);  p.vy = this._rand(20, 45); break;
      case 'snow':    p.vx = this._rand(-6, 6);  p.vy = this._rand(15, 30); break;
      case 'sand':    p.vx = this._rand(-160, -90); p.vy = 0; p.size = 1 + Math.random() * 1.5; break;
      case 'sparkle': p.vx = 0; p.vy = 0; break;
    }
    return p;
  }

  update(dt, W, H) {
    this.W = W; this.H = H;
    const s = Math.min(dt, 0.05);
    const k = this.kind;
    for (const p of this.parts) {
      p.phase += s * p.sway;
      if (k === 'dust') {
        p.x += p.vx * s; p.y += p.vy * s;
        if (Math.random() < 0.01) { p.vx = this._rand(-4, 4); p.vy = this._rand(-3, 3); }
      } else if (k === 'spores') {
        p.y += p.vy * s; p.x += Math.sin(p.phase) * 8 * s;
      } else if (k === 'petals') {
        p.y += p.vy * s; p.x += Math.sin(p.phase) * 22 * s; p.rot += p.vr * s;
      } else if (k === 'leaves') {
        p.y += p.vy * s; p.x += (p.vx + Math.sin(p.phase) * 10) * s; p.rot += p.vr * 2 * s;
      } else if (k === 'snow') {
        p.y += p.vy * s; p.x += Math.sin(p.phase) * 12 * s;
      } else if (k === 'sand') {
        p.x += p.vx * s; p.y += Math.sin(p.phase) * 4 * s;
      } else if (k === 'sparkle') {
      }
      if (p.y > H + 10) { Object.assign(p, this._spawn(-10)); }
      else if (p.y < -20) { Object.assign(p, this._spawn(H + 10)); }
      else if (p.x > W + 20) { Object.assign(p, this._spawn()); p.x = -10; }
      else if (p.x < -20) { Object.assign(p, this._spawn()); p.x = W + 10; }
    }
  }

  draw(ctx) {
    const k = this.kind;
    ctx.save();
    for (const p of this.parts) {
      let alpha = 1;
      if (k === 'sparkle') alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(p.phase * 2));
      const isRgba = typeof p.color === 'string' && p.color.startsWith('rgba');
      ctx.globalAlpha = isRgba ? alpha : alpha * 0.6;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (k === 'dust' || k === 'sand') {
        const len = k === 'sand' ? 10 : 5;
        const ang = Math.atan2(p.vy, p.vx);
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
        ctx.stroke();
      } else if (k === 'spores' || k === 'snow' || k === 'sparkle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'petals' || k === 'leaves') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * (k === 'leaves' ? 2.2 : 1.6), p.size * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// ============================================================
//  SoundManager — синтез звука через Web Audio API (без файлов)
// ============================================================
class SoundManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.gain = 0.15;
  }
  _ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.gain;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (e) { console.warn('[Sound] AudioContext недоступен', e); return false; }
  }
  // ленивый старт по первому жесту
  resume() {
    if (!this._ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setEnabled(on) { this.enabled = on; }
  _now() { return this.ctx.currentTime; }
  _tone(freq, dur, type, peak, attack = 0.005, detune = 0) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    const t = this._now();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  _noiseFiltered(dur, peak, freq, type = 'lowpass') {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filt = this.ctx.createBiquadFilter(); filt.type = type; filt.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = peak;
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start();
  }
  // Успешный ход — тихий тяжёлый каменный стук (lowpass-шум 0.06с + синус 120-160Гц)
  move() {
    if (!this.enabled || !this._ensure()) return;
    const f = 120 + Math.random() * 40;
    this._noiseFiltered(0.06, 0.10, 380, 'lowpass');
    this._tone(f, 0.09, 'sine', 0.4, 0.002);
  }
  // Запрещённый ход — глухой короткий контакт
  blocked() {
    if (!this.enabled || !this._ensure()) return;
    this._tone(82, 0.07, 'sine', 0.22, 0.001);
    this._noiseFiltered(0.03, 0.05, 200, 'lowpass');
  }
  // Подсказка — тонкий каменный резонанс (1200Гц + обертон, быстрый спад)
  hint() {
    if (!this.enabled || !this._ensure()) return;
    this._tone(1200, 0.5, 'sine', 0.18, 0.004);
    this._tone(1800, 0.4, 'sine', 0.07, 0.004);
  }
  // Победа — глубокий древний колокол (98Гц + негармонические обертоны, спад 2с)
  win() {
    if (!this.enabled || !this._ensure()) return;
    this._tone(98, 2.0, 'sine', 0.5, 0.01);
    this._tone(98 * 1.48, 1.8, 'sine', 0.16, 0.01); // негармонический обертон
    this._tone(98 * 2.13, 1.5, 'sine', 0.09, 0.01);
  }
  // Финал — 73Гц, 2.5с
  finale() {
    if (!this.enabled || !this._ensure()) return;
    this._tone(73, 2.5, 'sine', 0.55, 0.01);
    this._tone(73 * 1.48, 2.2, 'sine', 0.18, 0.01);
  }
  // Смена биома — мягкий ветровой сдвиг 0.8с
  biomeShift() {
    if (!this.enabled || !this._ensure()) return;
    this._noiseFiltered(0.8, 0.06, 900, 'bandpass');
  }
}

// ============================================================
//  AmbientManager — фоновый эмбиент (Web Audio, синтез)
//  Ветер (зацикленный шум через lowpass + LFO) + флейта (пентатоника).
// ============================================================
class AmbientManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.windGain = null;
    this.windFilter = null;
    this.windLFO = null;
    this.fluteTimer = null;
    this.fluteGain = null;
    this.biome = 'KYOTO';
    this._baseFreq = 450;
  }
  _ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0; // плавно поднимем при включении
      this.master.connect(this.ctx.destination);
      this._buildWind();
      this._scheduleFlute();
      return true;
    } catch (e) { console.warn('[Ambient] недоступен', e); return false; }
  }
  _buildWind() {
    const ctx = this.ctx;
    // буфер белого шума 2с
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = this._baseFreq;
    const g = ctx.createGain(); g.gain.value = 0.03;
    // LFO на частоту фильтра (0.1Гц, глубина +-15%)
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.1;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = this._baseFreq * 0.15;
    lfo.connect(lfoGain); lfoGain.connect(filt.frequency);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(); lfo.start();
    this.windGain = g; this.windFilter = filt; this.windLFO = lfo;
    this.windLFO.__lfoGain = lfoGain;
  }
  _scheduleFlute() {
    const period = this._flutePeriod();
    this.fluteTimer = setTimeout(() => {
      if (this.enabled && this.ctx) this._playFlute();
      this._scheduleFlute();
    }, period * 1000);
  }
  _flutePeriod() {
    // SAKURA/KYOTO — 5-9с, WINTER/GLACIER — 10-18с, остальные 6-14с
    if (this.biome === 'SAKURA' || this.biome === 'KYOTO') return 5 + Math.random() * 4;
    if (this.biome === 'WINTER' || this.biome === 'GLACIER') return 10 + Math.random() * 8;
    return 6 + Math.random() * 8;
  }
  _playFlute() {
    const ctx = this.ctx;
    const scale = [294, 349, 392, 440, 587];
    const f = scale[Math.floor(Math.random() * scale.length)];
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    // лёгкое вибрато 5Гц
    const vib = ctx.createOscillator(); vib.frequency.value = 5;
    const vibGain = ctx.createGain(); vibGain.gain.value = 3;
    vib.connect(vibGain); vibGain.connect(o.frequency);
    const g = ctx.createGain(); g.gain.value = 0.0;
    o.connect(g); g.connect(this.master);
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.4);   // атака 0.4с
    g.gain.linearRampToValueAtTime(0.0001, t + 0.4 + 1.6); // релиз 1.6с
    o.start(t); vib.start(t);
    o.stop(t + 2.1); vib.stop(t + 2.1);
  }
  // частота фильтра ветра по биому
  _freqFor(biome) {
    if (biome === 'WINTER') return 350;
    if (biome === 'DESERT') return 750;
    if (biome === 'GLACIER') return 500;
    return 450;
  }
  start() {
    if (!this._ensure()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = true;
    // плавно поднимаем мастер за 0.5с
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(1.0, t + 0.5);
  }
  stop() {
    if (!this.ctx) { this.enabled = false; return; }
    this.enabled = false;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0.0, t + 0.5); // глушим за 0.5с
  }
  // обновление при смене биома — без перезапуска контекста
  setBiome(biome) {
    this.biome = biome;
    const f = this._freqFor(biome);
    this._baseFreq = f;
    if (this.windFilter) {
      const t = this.ctx.currentTime;
      this.windFilter.frequency.cancelScheduledValues(t);
      this.windFilter.frequency.setValueAtTime(this.windFilter.frequency.value, t);
      this.windFilter.frequency.linearRampToValueAtTime(f, t + 0.3);
      // LFO глубина тоже от базовой частоты
      if (this.windLFO && this.windLFO.__lfoGain) {
        this.windLFO.__lfoGain.gain.setValueAtTime(f * 0.15, t);
      }
    }
  }
}

// ============================================================
//  YandexManager — Яндекс Игры SDK (опционален, не ломает локаль)
// ============================================================
class YandexManager {
  constructor() { this.ys = null; this.player = null; this.ready = false; this.failed = false; }
  init() {
    if (this.ready || this.failed) return;
    // Только вне локального/файлового окружения грузим SDK
    const host = window.location && window.location.hostname;
    const isLocal = !host || host === 'localhost' || host === '127.0.0.1' || host === '' || host === 'file';
    if (isLocal) { this.failed = true; console.log('[Yandex] Локальный запуск — SDK не грузим'); return; }
    if (!window.YaGames) {
      const s = document.createElement('script');
      s.src = 'https://yandex.ru/games/sdk/v2.js';
      s.async = true;
      s.onload = () => this._boot();
      s.onerror = () => { this.failed = true; console.warn('[Yandex] Не удалось загрузить SDK'); };
      document.head.appendChild(s);
    } else {
      this._boot();
    }
  }
  _boot() {
    if (!window.YaGames) { this.failed = true; return; }
    window.YaGames.init().then(ys => {
      this.ys = ys;
      return ys.getPlayer({ scopes: false }).then(p => { this.player = p; this.ready = true; console.log('[Yandex] Игрок готов'); });
    }).catch(e => { this.failed = true; console.warn('[Yandex] init ошибка', e); });
  }
  submitScore(moves) {
    if (!this.ready || !this.ys) return;
    try {
      this.ys.getLeaderboards().setLeaderboardScore('stonesbook', moves);
    } catch (e) { console.warn('[Yandex] Рейтинг недоступен', e); }
  }
}

// ============================================================
//  LocalStorageManager
// ============================================================
class LocalStorageManager {
  constructor(key) { this.key = key; this.available = this.checkAvailable(); }
  checkAvailable() {
    try { const t = "__t__"; window.localStorage.setItem(t, "1"); window.localStorage.removeItem(t); return true; }
    catch (e) { console.warn("[Save] LocalStorage недоступен:", e.message); return false; }
  }
  save(data) { if (!this.available) return false; try { window.localStorage.setItem(this.key, JSON.stringify(data)); return true; } catch (e) { return false; } }
  load() { if (!this.available) return null; try { const r = window.localStorage.getItem(this.key); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  clear() { if (!this.available) return; try { window.localStorage.removeItem(this.key); } catch (e) {} }
}


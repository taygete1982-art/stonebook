// ============================================================
//  Книга Камней — рендеринг (render.js). Дословно из engine.js.
//  Расширяет Game.prototype. Грузится ПОСЛЕ game.js.
// ============================================================
Object.assign(Game.prototype, {
  renderBackgroundCache(W, H) {
    const c = this.bgCanvas, dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(W * dpr); c.height = Math.floor(H * dpr);
    const g = this.bgCtx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const cfg = this.biomeConfig || Levels.BIOMES.KYOTO;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, cfg.sand[0]); grad.addColorStop(1, cfg.sand[1]);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
 // зерно фона
 g.fillStyle = cfg.accent; g.globalAlpha = 0.12;
 for (let i = 0; i < (W * H) / 1400; i++) g.fillRect(Math.random() * W, Math.random() * H, 1, 1);
 g.globalAlpha = 1;
 // Дальние силуэты по биому (перед drawDecor)
 this.drawBiomeSilhouettes(g, W, H, cfg);
 if (cfg.atmo && cfg.atmo.decor) this.drawDecor(g, W, H, cfg.atmo.decor);
    // Биом-виньетка (Этап 1.5) — в кэше фона
    this._drawBiomeVignette(g, W, H, cfg);
  },
  _drawBiomeVignette(g, W, H, cfg) {
    const biome = (cfg && cfg.nameRu) || '';
    g.save();
    if (biome === 'Лёд' || biome === 'Зима') {
      // морозная виньетка по краям
      const vg = g.createRadialGradient(W/2, H/2, Math.min(W,H)*0.25, W/2, H/2, Math.max(W,H)*0.7);
      vg.addColorStop(0, 'rgba(200,225,245,0)'); vg.addColorStop(1, 'rgba(120,160,200,0.45)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    } else if (biome === 'Мох') {
      // тёмная влажная виньетка
      const vg = g.createRadialGradient(W/2, H/2, Math.min(W,H)*0.2, W/2, H/2, Math.max(W,H)*0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,30,10,0.50)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    } else if (biome === 'Пустыня') {
      // светлая тёплая дымка
      const vg = g.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, 'rgba(255,240,200,0.22)'); vg.addColorStop(1, 'rgba(225,190,120,0.10)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    } else if (biome === 'Осень') {
      const vg = g.createRadialGradient(W/2, H/2, Math.min(W,H)*0.3, W/2, H/2, Math.max(W,H)*0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,50,20,0.28)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }
    g.restore();
  },
  drawDecor(g, W, H, decor) {
    g.save();
    g.globalAlpha = 0.14;
    if (decor === 'bamboo') {
      g.strokeStyle = 'rgba(120,140,90,1)'; g.lineWidth = 6; g.lineCap = 'round';
      const xs = [W * 0.04, W * 0.10, W * 0.92, W * 0.97];
      for (const x of xs) {
        g.beginPath(); g.moveTo(x, H); g.lineTo(x, H * 0.18); g.stroke();
        for (let y = H * 0.2; y < H; y += 60) { g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.stroke(); }
      }
    } else if (decor === 'mossstones') {
      g.fillStyle = 'rgba(110,150,100,1)';
      const blobs = [[W * 0.08, H * 0.92, 60], [W * 0.16, H * 0.97, 40], [W * 0.9, H * 0.93, 64], [W * 0.83, H * 0.98, 38]];
      for (const [x, y, r] of blobs) { g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); g.fill(); }
    } else if (decor === 'branch') {
      g.strokeStyle = 'rgba(90,70,80,1)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(W * 0.0, H * 0.10); g.quadraticCurveTo(W * 0.4, H * 0.03, W * 0.7, H * 0.12); g.stroke();
      g.fillStyle = 'rgba(230,150,180,1)';
      const dots = [[W*0.15,H*0.09],[W*0.32,H*0.07],[W*0.5,H*0.08],[W*0.66,H*0.11],[W*0.2,H*0.12]];
      for (const [x, y] of dots) { g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }
    } else if (decor === 'maple') {
      g.strokeStyle = 'rgba(120,80,40,1)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(W * 0.0, H * 0.08); g.quadraticCurveTo(W * 0.45, H * 0.02, W * 0.75, H * 0.10); g.stroke();
      g.fillStyle = 'rgba(200,100,40,1)';
      const dots = [[W*0.18,H*0.07],[W*0.36,H*0.05],[W*0.55,H*0.06],[W*0.7,H*0.09],[W*0.28,H*0.10]];
      for (const [x, y] of dots) { g.beginPath(); g.ellipse(x, y, 6, 4, 0.5, 0, Math.PI * 2); g.fill(); }
    } else if (decor === 'drifts') {
      g.fillStyle = 'rgba(255,255,255,1)';
      for (const [x, y, r] of [[W*0.0,H*0.95,W*0.22],[W*0.16,H, W*0.16],[W*0.84,H*0.95,W*0.22],[W*1.0,H*0.97,W*0.18]]) {
        g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI * 2); g.fill();
      }
    } else if (decor === 'dunes') {
      g.strokeStyle = 'rgba(190,150,80,1)'; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const yb = H * (0.82 + i * 0.06);
        g.beginPath(); g.moveTo(0, yb);
        for (let x = 0; x <= W; x += 40) g.quadraticCurveTo(x + 20, yb + (i%2?14:-14), x + 40, yb);
        g.stroke();
      }
    } else if (decor === 'cracks') {
      g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 1.5;
      const cracks = [[0,0,W*0.12,H*0.2,W*0.08,H*0.4],[W,H*0.0,W*0.88,H*0.22,W*0.93,H*0.45],[0,H,W*0.15,H*0.8,W*0.08,H*0.6]];
      for (const c of cracks) {
        g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[2], c[3]); g.lineTo(c[4], c[5]); g.stroke();
      }
    }
    g.restore();
  },
  drawBiomeSilhouettes(g, W, H, cfg) {
    const biome = (cfg && cfg.nameRu) || '';
    // Адаптивная тёмность: светлые биомы — темнее силуэты
    const dark = (biome === 'Пустыня' || biome === 'Весна' || biome === 'Зима') ? 0.22 : 0.14;
    g.save();
    g.globalAlpha = dark;
    g.fillStyle = 'rgba(10,8,4,0.55)';
    g.strokeStyle = 'rgba(10,8,4,0.35)';
    g.lineWidth = 2;
    if (biome === 'Рассвет') { // KYOTO — холмы
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const bx = i * (W / 4) + 10, bw = W / 4 - 10;
        const bh = 40 + (i % 2) * 20;
        const by = H - 140 - bh;
        g.moveTo(bx, by); g.quadraticCurveTo(bx + bw / 2, by - bh, bx + bw, by);
      }
      g.fill();
    } else if (biome === 'Мох') { // MOSS — тёмная линия деревьев
      g.strokeStyle = 'rgba(10,8,4,0.45)';
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const x = 80 + i * 90, th = 160 + (i % 3) * 30;
        g.moveTo(x, H - 100); g.lineTo(x - 20, H - 100 - th);
        g.lineTo(x + 20, H - 100 - th); g.lineTo(x, H - 100);
      }
      g.stroke();
    } else if (biome === 'Весна') { // SAKURA — светлая ветвь
      g.strokeStyle = 'rgba(10,8,4,0.30)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(W * 0.04, H * 0.10);
      g.bezierCurveTo(W * 0.3, H * 0.03, W * 0.6, H * 0.04, W * 0.96, H * 0.08);
      for (let i = 0; i < 4; i++) {
        const bx = W * 0.2 + i * (W * 0.2), by = H * 0.10;
        g.moveTo(bx, by); g.lineTo(bx + 10, by - 20);
      }
      g.stroke();
    } else if (biome === 'Осень') { // AUTUMN — гряда
      g.fillStyle = 'rgba(10,8,4,0.06)';
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const y = H - 120 - i * 40;
        g.moveTo(0, y); g.lineTo(W, y);
      }
      g.fill();
    } else if (biome === 'Зима') { // WINTER — ровный горизонт
      g.fillStyle = 'rgba(10,8,4,0.18)';
      g.fillRect(0, H - 100, W, 2);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(0, H - 110, W, 2);
    } else if (biome === 'Пустыня') { // DESERT — линия дюн
      g.strokeStyle = 'rgba(10,8,4,0.20)';
      g.lineWidth = 4;
      g.beginPath();
      for (let i = 0; i < 2; i++) {
        const y = H - 90 - i * 60;
        g.moveTo(0, y);
        for (let x = 0; x <= W; x += 50) g.quadraticCurveTo(x + 25, y - 20, x + 50, y);
      }
      g.stroke();
    } else if (biome === 'Лёд') { // GLACIER — пики
      g.fillStyle = 'rgba(10,8,4,0.16)';
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const x = 60 + i * 80;
        g.moveTo(x, H - 180); g.lineTo(x - 25, H - 220); g.lineTo(x + 25, H - 220);
      }
      g.fill();
    }
    g.restore();
  },
  renderPlatformCache(W, H) {
    const c = this.platformCanvas, dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(W * dpr); c.height = Math.floor(H * dpr);
    const g = this.platformCtx; if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);

    const cfg = this.biomeConfig || Levels.BIOMES.KYOTO;
    const ox = this.offsetX, oy = this.offsetY;
    const bw = this.boardPx, bh = bw * (this.gridH / this.gridW);
    const pad = 10;
    const x0 = ox - pad, y0 = oy - pad, pw = bw + pad * 2, ph = bh + pad * 2;

    // Детерминированный PRNG (мультипликативный конгруэнтный), seed 777
    let state = 777;
    const rnd = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 0xFFFFFFFF; };

    // Контур площадки — неровный полигон (джиттер ±2px от PRNG)
    const jit = () => (rnd() * 2 - 1) * 2;
    const corners = [
      [x0 + jit(), y0 + jit()],
      [x0 + pw / 2 + jit(), y0 + jit()],
      [x0 + pw + jit(), y0 + jit()],
      [x0 + pw + jit(), y0 + ph / 2 + jit()],
      [x0 + pw + jit(), y0 + ph + jit()],
      [x0 + pw / 2 + jit(), y0 + ph + jit()],
      [x0 + jit(), y0 + ph + jit()],
      [x0 + jit(), y0 + ph / 2 + jit()]
    ];
    const tracePath = () => {
      g.beginPath();
      g.moveTo(corners[0][0], corners[0][1]);
      for (let i = 1; i < corners.length; i++) g.lineTo(corners[i][0], corners[i][1]);
      g.closePath();
    };

    // Толщина плиты: контур сдвинут вниз на 8px, тёмная заливка
    g.save();
    g.translate(0, 8);
    tracePath();
    g.fillStyle = this.shade(cfg.sand[1], -0.45);
    g.fill();
    g.restore();

    // Верхняя грань плиты — внутри clip по контуру
    g.save();
    tracePath();
    g.clip();
    g.fillStyle = this.shade(cfg.sand[1], -0.12);
    g.fillRect(x0 - 4, y0 - 4, pw + 8, ph + 8);

    // Тональные пятна (6 шт, альфа 0.02-0.06, тёмные/светлые)
    for (let i = 0; i < 6; i++) {
      const r = 40 + rnd() * 80;
      const sx = x0 + rnd() * pw, sy = y0 + rnd() * ph;
      const dark = rnd() < 0.5;
      g.globalAlpha = 0.02 + rnd() * 0.04;
      g.fillStyle = dark ? 'rgba(0,0,0,1)' : 'rgba(255,255,255,1)';
      g.beginPath(); g.ellipse(sx, sy, r, r * (0.6 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2); g.fill();
    }
    // Зерно — 250 точек
    g.globalAlpha = 0.04;
    g.fillStyle = '#000';
    for (let i = 0; i < 250; i++) {
      g.fillRect(x0 + rnd() * pw, y0 + rnd() * ph, 1, 1);
    }
    g.globalAlpha = 1;

    // Фаска: светлая по верхней/левой, тёмная по нижней/правой
    const biome = cfg.nameRu;
    if (biome === 'Мох') {
      g.fillStyle = 'rgba(110,150,100,0.5)';
      for (let i = 0; i < 30; i++) g.fillRect(x0 + rnd() * pw, y0 + rnd() * ph, 1.5, 1.5);
    } else if (biome === 'Зима' || biome === 'Лёд') {
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1;
      for (let i = 0; i < 20; i++) {
        const sx = x0 + rnd() * pw, sy = y0 + rnd() * ph;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 2 + rnd() * 3, sy + 4 + rnd() * 4); g.stroke();
      }
    } else if (biome === 'Пустыня') {
      g.fillStyle = 'rgba(180,150,90,0.5)';
      for (let i = 0; i < 40; i++) g.fillRect(x0 + rnd() * pw, y0 + rnd() * ph, 1.5, 1.5);
    }

    // Фаска: светлая по верхней/левой, тёмная по нижней/правой
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.moveTo(corners[7][0], corners[7][1]); g.lineTo(corners[0][0], corners[0][1]); g.lineTo(corners[1][0], corners[1][1]); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.moveTo(corners[2][0], corners[2][1]); g.lineTo(corners[4][0], corners[4][1]); g.lineTo(corners[6][0], corners[6][1]); g.stroke();

    g.restore();
  },
  cellToPx(x, y) { return { px: this.offsetX + x * this.cellSize, py: this.offsetY + y * this.cellSize }; },
  draw() {
    const ctx = this.ctx; if (!ctx) return;
    const W = window.innerWidth, H = window.innerHeight;
    ctx.clearRect(0, 0, W, H); ctx.drawImage(this.bgCanvas, 0, 0, W, H);
    // Следы на песке (Часть 3) — между фоном и блоками
    if (this.trailsCanvas) ctx.drawImage(this.trailsCanvas, 0, 0, W, H);
    // Каменная площадка (Этап 1.2): площадка из platformCanvas
    ctx.drawImage(this.platformCanvas, 0, 0, W, H);
    // Врата у нижней грани в колонках выхода (Этап 1.3)
    this.drawGates(ctx);
    // Ловушки — под блоками (Часть 1.4)
    if (this.traps && this.traps.length) this.drawTraps(ctx);
    for (const b of this.blocks) this.drawBlock(b);
    // Подсказка: подсветка массива блоков (пара магнитов — целиком)
    if (this.hintBlocks.length) for (const b of this.hintBlocks) this.drawHintGhost(b);
    if (this.particles) this.particles.draw(ctx);
    const main = this.blocks.find(b => b.type === 'MAIN');
    if (main && main.x === Levels.EXIT_X && main.y === Levels.EXIT_Y && !this.won && !this._victoryPlaying) this._beginVictory();
  },
  cellToPx(x, y) { return { px: this.offsetX + x * this.cellSize, py: this.offsetY + y * this.cellSize }; },
  lightFor(biomeKey) {
    switch (biomeKey) {
      case 'KYOTO':   return { lx: -0.86, ly: -0.50, height: 0.22, softness: 0.88, warmth: 0.92, tint: [255, 224, 170] }; // Рассвет: низко слева, тёплый
      case 'MOSS':    return { lx: -0.42, ly: -0.72, height: 0.60, softness: 0.62, warmth: 0.18, tint: [188, 214, 168] }; // Мох: рассеянный, прохладный
      case 'SAKURA':  return { lx: -0.72, ly: -0.70, height: 0.66, softness: 0.60, warmth: 0.72, tint: [248, 206, 226] }; // Весна: сверху-слева, тёпло-розовый
      case 'AUTUMN':  return { lx:  0.86, ly: -0.42, height: 0.30, softness: 0.82, warmth: 0.95, tint: [236, 180, 120] }; // Осень: низко справа, тёплый
      case 'WINTER':  return { lx:  0.10, ly: -0.98, height: 0.95, softness: 0.28, warmth: 0.12, tint: [222, 230, 245] }; // Зима: высоко, холодно, почти без теней
      case 'DESERT':  return { lx:  0.16, ly: -0.97, height: 0.90, softness: 0.20, warmth: 0.85, tint: [250, 232, 180] }; // Пустыня: высоко, жёстко, короткие
      case 'GLACIER': return { lx: -0.82, ly: -0.46, height: 0.30, softness: 0.52, warmth: 0.34, tint: [196, 222, 244] }; // Лёд: низко слева, холодный синий
      default:        return { lx: -0.86, ly: -0.50, height: 0.50, softness: 0.55, warmth: 0.55, tint: [240, 230, 200] };
    }
  },
  _stoneWeight(type) {
    switch (type) {
      case 'MAIN':    return 1.0;
      case 'VERT':
      case 'HORIZ':   return 0.55;
      case 'VLOCK':
      case 'HLOCK':   return 0.6;
      case 'STATUE':  return 0.4;
      case 'MAGNET':  return 0.32;
      default:        return 0.22; // SMALL
    }
  },
  _lightShadow(type) {
    const L = this.lightFor(this.currentBiome);
    const w = this._stoneWeight(type);
    const lenBase = (1 - L.height) * 20 * (0.65 + w * 0.7);
    const ox = -L.lx * lenBase;
    const oy = -L.ly * lenBase;
    const blur = 3 + L.softness * 17 * (0.7 + w * 0.6);
    const alpha = 0.16 + w * 0.13;
    const r = Math.round(60 * (1 - L.warmth) + 60 * L.warmth);
    const g = Math.round(62 * (1 - L.warmth) + 42 * L.warmth);
    const b = Math.round(92 * (1 - L.warmth) + 24 * L.warmth);
    return { color: `rgba(${r},${g},${b},${alpha.toFixed(3)})`, blur: blur, ox: ox, oy: oy };
  },
  _biomeShadow() { return this._lightShadow('VERT'); },
  drawGates(ctx) {
    const cs = this.cellSize, ox = this.offsetX, oy = this.offsetY;
    const exit = this.cellToPx(Levels.EXIT_X, Levels.EXIT_Y);
    const gx = exit.px, gy = oy + this.gridH * cs; // низ поля
    const gw = this.cellSize * 2; // 2 клетки ширины
    const stH = cs * 1.15, postW = cs * 0.30;
    const lintH = cs * 0.28;
    const glow = (this._victoryPlaying && this._gateGlow) ? this._gateGlow : 0.18;
    ctx.save();
    // свечение внутри проёма
    const eg = ctx.createLinearGradient(gx, gy, gx, gy + cs * 0.6);
    eg.addColorStop(0, `rgba(255,238,190,${0.10 + glow * 0.5})`);
    eg.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = eg;
    ctx.fillRect(gx, gy, gw, cs * 0.6);
    // тёмный проём под полем
    ctx.fillStyle = 'rgba(20,16,10,0.55)';
    ctx.fillRect(gx + postW * 0.6, gy, gw - postW * 1.2, cs * 0.5);
    // стойки
    const stoneGrad = ctx.createLinearGradient(gx, 0, gx + postW, 0);
    stoneGrad.addColorStop(0, 'rgba(96,88,74,1)'); stoneGrad.addColorStop(1, 'rgba(60,54,44,1)');
    ctx.fillStyle = stoneGrad;
    this.roundRect(ctx, gx - postW * 0.2, gy - stH, postW, stH, 3); ctx.fill();
    this.roundRect(ctx, gx + gw - postW * 0.8, gy - stH, postW, stH, 3); ctx.fill();
    // перемычка
    const topY = gy - stH - lintH * 0.2;
    this.roundRect(ctx, gx - postW * 0.3, topY, gw + postW * 0.6, lintH, 4); ctx.fill();
    // резной знак на перемычке
    ctx.strokeStyle = 'rgba(230,220,200,0.5)'; ctx.lineWidth = 1.5;
    const cxm = gx + gw / 2, cym = topY + lintH / 2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3; a += 0.3) {
      const rr = (a / (Math.PI * 3)) * (postW * 0.6);
      const x = cxm + Math.cos(a) * rr, y = cym + Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  },
  drawTraps(ctx) {
    for (const tr of this.traps) {
      const { px, py } = this.cellToPx(tr.x, tr.y);
      const s = this.cellSize;
      ctx.save();
      if (tr.kind === 'main') {
        // неглубокое круглое углубление — часть камня, а не UI
        const cx = px + s / 2, cy = py + s / 2, R = s * 0.32;
        // заливка-тень
        ctx.fillStyle = 'rgba(0,0,0,0.10)';
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        // внутренняя тень: тёмная дуга сверху-слева
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, Math.PI * 0.75, Math.PI * 1.5);
        ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 3; ctx.stroke();
        // светлая кромка снизу-справа
        ctx.beginPath();
        ctx.arc(cx, cy, R, Math.PI * 0.75, Math.PI * 1.5);
        ctx.strokeStyle = 'rgba(255,250,240,0.18)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        // резной диагональный штрих
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.35);
        ctx.strokeStyle = 'rgba(20,14,8,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-R * 0.6, 0); ctx.lineTo(R * 0.6, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,250,240,0.25)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-R * 0.6, 1); ctx.lineTo(R * 0.6, 1); ctx.stroke();
        ctx.restore();
      } else if (tr.kind === 'small') {
        // маленькое квадратное углубление (~40% клетки) с точкой-впадиной
        const sz = s * 0.4, dx = (s - sz) / 2, dy = (s - sz) / 2;
        ctx.fillStyle = 'rgba(0,0,0,0.10)';
        ctx.fillRect(px + dx, py + dy, sz, sz);
        // внутренняя тень
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
        ctx.strokeRect(px + dx, py + dy, sz, sz);
        // светлая кромка
        ctx.strokeStyle = 'rgba(255,250,240,0.20)'; ctx.lineWidth = 1;
        ctx.strokeRect(px + dx + 1, py + dy + 1, sz - 2, sz - 2);
        // точка-впадина в центре
        const cx = px + s / 2, cy = py + s / 2, r = s * 0.08;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        const tg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
        tg.addColorStop(0, 'rgba(255,250,240,0.25)'); tg.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = tg; ctx.fill();
      }
      ctx.restore();
    }
  },
  blockColors() {
    const cfg = this.biomeConfig || Levels.BIOMES.KYOTO;
    return [this.shade(cfg.accent, -0.25), this.shade(cfg.accent, -0.45), this.shade(cfg.accent, -0.1)];
  },
  shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, Math.round(r + r * amt)));
    g = Math.max(0, Math.min(255, Math.round(g + g * amt)));
    b = Math.max(0, Math.min(255, Math.round(b + b * amt)));
    return `rgb(${r},${g},${b})`;
  },
  drawBlock(b) {
    const ctx = this.ctx, t = Levels.TYPES[b.type];
    const vis = this._blockVisual(b);
    const { px, py } = vis;
    const w = t.w * this.cellSize, h = t.h * this.cellSize, pad = 3;
    const [cMain, cGen, cSma] = this.blockColors();
    const idx0 = this.blocks.indexOf(b);
    const seed0 = (b.x * 7 + b.y * 13 + idx0 * 31 + 101) >>> 0;
    let fill1, fill2;
    if (b.type === 'MAIN') { fill1 = cMain; fill2 = this.shade(cMain, -0.25); }
    else if (b.type === 'VERT' || b.type === 'HORIZ') { fill1 = cGen; fill2 = this.shade(cGen, -0.25); }
    else if (b.type === 'VLOCK' || b.type === 'HLOCK') { fill1 = this.shade(cGen, 0.1); fill2 = this.shade(cGen, -0.2); }
    else if (b.type === 'STATUE') { fill1 = '#cfcabf'; fill2 = '#a39c8d'; }
    else if (b.type === 'MAGNET') { fill1 = this.shade(cSma, 0.15); fill2 = this.shade(cSma, -0.35); }
    else { fill1 = cSma; fill2 = this.shade(cSma, -0.25); }

    const isHinted = this.hintBlocks.includes(b);

    // Победа: растворение MAIN (Этап 1.4)
    if (b.type === 'MAIN' && this._victoryPlaying && this._victoryAlpha != null) {
      ctx.save();
      ctx.globalAlpha = this._victoryAlpha;
    }

    // STATUE — без тени парения
    const isStatue = t.static;
    if (isHinted) {
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 200);
      ctx.save(); ctx.shadowColor = `rgba(255,215,0,${0.5 + 0.5 * pulse})`; ctx.shadowBlur = 18 + 12 * pulse;
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,215,0,0.95)";
      this.roundRect(ctx, px + pad, py + pad, w - pad * 2, h - pad * 2, 8); ctx.stroke(); ctx.restore();
    }

    ctx.save();
    if (!isStatue) {
      const sh = this._biomeShadow();
      ctx.shadowColor = sh.color;
      ctx.shadowBlur = sh.blur;
      ctx.shadowOffsetX = sh.ox;
      ctx.shadowOffsetY = sh.oy;
    }
    // Скруглённая плита со сколами (Этап 1.1)
    if (b.type === 'SMALL') {
      this._drawPebble(ctx, px, py, w, h, pad, fill1, fill2, seed0);
    } else {
      this._drawSlab(ctx, px, py, w, h, pad, fill1, fill2, seed0);
    }
    ctx.restore();
    if (b.type === 'MAIN' && this._victoryPlaying && this._victoryAlpha != null) ctx.restore();
    // крапинки/трещины (детерминированные) для всех камней
    // this._drawStoneDetail(ctx, px, py, w, h, pad, b, seed0); // отключено — чёрточки

    // STATUE — маленький идол: постамент + тело + голова (Этап 1.1)
    if (isStatue) {
      ctx.save();
      ctx.beginPath(); this.roundRect(ctx, px + 3, py + 3, w - 6, h - 6, 4); ctx.clip();
      const bw2 = w * 0.8, bx = px + (w - bw2) / 2;
      // постамент
      ctx.fillStyle = 'rgba(60,54,46,0.9)';
      ctx.fillRect(bx, py + h * 0.7, bw2, h * 0.26);
      // тело
      const tg = ctx.createLinearGradient(px, py, px, py + h);
      tg.addColorStop(0, fill1); tg.addColorStop(1, fill2);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(px + w * 0.34, py + h * 0.72);
      ctx.lineTo(px + w * 0.66, py + h * 0.72);
      ctx.lineTo(px + w * 0.6, py + h * 0.38);
      ctx.lineTo(px + w * 0.4, py + h * 0.38);
      ctx.closePath(); ctx.fill();
      // голова
      ctx.beginPath(); ctx.arc(px + w / 2, py + h * 0.30, w * 0.14, 0, Math.PI * 2); ctx.fill();
      // тёмная трещина
      ctx.strokeStyle = 'rgba(40,30,20,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + w * 0.5, py + h * 0.4);
      ctx.lineTo(px + w * 0.56, py + h * 0.66);
      ctx.stroke();
      ctx.restore();
    }

    // MAGNET — высеченная руна + железная скоба пары (без неона)
    if (t.magnet) {
      const pair = this._magnetPair(b);
      ctx.save();
      // железная скоба: соединяет смежную пару
      if (pair) {
        const pv = this._blockVisual(pair);
        const pw = window.Levels.TYPES[pair.type].w * this.cellSize;
        const ph = window.Levels.TYPES[pair.type].h * this.cellSize;
        // определяем, по какой оси соединение
        const abx = Math.min(px, pv.px), aby = Math.min(py, pv.py);
        const abw = Math.max(px + w, pv.px + pw) - abx;
        const abh = Math.max(py + h, pv.py + ph) - aby;
        // две металлические пластины на соприкасающихся гранях
        const mw = this.cellSize * 0.18;
        ctx.fillStyle = 'rgba(50,45,40,0.9)';
        ctx.shadowColor = 'transparent';
        // планка по вертикали (если высота больше ширины пары)
        if (abh > abw) {
          ctx.fillRect(abx - mw / 2, aby, mw, abh);
          ctx.fillRect(abx + abw - mw / 2, aby, mw, abh);
          // соединительная линия между планками
          const midY = aby + abh / 2;
          ctx.fillRect(abx, midY - mw / 2, abw, mw);
        } else {
          // Горизонтальная пара: пластины слева и справа, линия между
          ctx.fillRect(abx - mw, aby, mw, abh);
          ctx.fillRect(abx + abw, aby, mw, abh);
          const midY = aby + abh / 2;
          ctx.fillRect(abx, midY - mw / 2, abw, mw);
        }
      }
      ctx.restore();
      // высеченная руна (тёмная + светлая кромка, как у MAIN)
      ctx.save();
      ctx.beginPath(); this.roundRect(ctx, px + 3, py + 3, w - 6, h - 6, 4); ctx.clip();
      const cx = px + w / 2, cy = py + h / 2, R = Math.min(w, h) * 0.24;
      // тёмная руна
      ctx.strokeStyle = 'rgba(20,14,8,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.moveTo(cx - R * 0.7, cy - R * 0.4);
      ctx.lineTo(cx + R * 0.7, cy - R * 0.4);
      ctx.moveTo(cx - R * 0.5, cy + R * 0.5);
      ctx.lineTo(cx + R * 0.5, cy + R * 0.5);
      ctx.stroke();
      // светлая кромка руны +1px
      ctx.strokeStyle = 'rgba(255,250,240,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.moveTo(cx - R * 0.7, cy - R * 0.4);
      ctx.lineTo(cx + R * 0.7, cy - R * 0.4);
      ctx.moveTo(cx - R * 0.5, cy + R * 0.5);
      ctx.lineTo(cx + R * 0.5, cy + R * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // VLOCK/HLOCK — высеченные пазы вдоль разрешённой оси (Этап 1.1)
    if (t.locked) this._drawLockGrooves(ctx, b, px, py, w, h, t.locked);

    // Узор на MAIN: высеченный символ (спираль по умолчанию, иначе this.pattern)
    if (b.type === 'MAIN') {
      const sym = (this.pattern && this.pattern !== 'none') ? this.pattern : 'spiral';
      this._drawEngravedSymbol(ctx, px, py, w, h, sym);
      // потёртость снизу
      ctx.save();
      ctx.beginPath(); this.roundRect(ctx, px + 3, py + 3, w - 6, h - 6, 8); ctx.clip();
      const wg = ctx.createLinearGradient(px, py + h * 0.7, px, py + h);
      wg.addColorStop(0, 'rgba(255,250,240,0)'); wg.addColorStop(1, 'rgba(255,250,240,0.18)');
      ctx.fillStyle = wg; ctx.fillRect(px, py + h * 0.7, w, h * 0.3);
      ctx.restore();
    }

    // Детерминированные текстуры камня по биому
    const idx = this.blocks.indexOf(b);
    const seed = (b.x * 7 + b.y * 13 + idx * 31) >>> 0;
    const rnd = (n) => {
      let x = (seed + n * 2654435761) >>> 0;
      x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
      return (x % 1000) / 1000;
    };
    const biome = (this.biomeConfig && this.biomeConfig.nameRu) || '';
    ctx.save();
    if (biome === 'Мох') {
      ctx.fillStyle = "rgba(120,170,110,0.35)";
      const n = 4 + Math.floor(rnd(1) * 3);
      for (let i = 0; i < n; i++) {
        const cx = px + pad + 4 + rnd(i * 2) * (w - pad * 2 - 8);
        const cy = py + pad + 4 + rnd(i * 2 + 1) * (h - pad * 2 - 8);
        ctx.beginPath(); ctx.arc(cx, cy, 2 + rnd(i * 3) * 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'Лёд') {
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.2;
      const n = 1 + Math.floor(rnd(1) * 2);
      for (let i = 0; i < n; i++) {
        const sx = px + pad + rnd(i * 2) * (w - pad * 2);
        const sy = py + pad + 2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (rnd(i*2+1)-0.5)*10, py + h - pad - 2); ctx.stroke();
      }
    } else if (biome === 'Зима') {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(px + pad + 1, py + pad + 1, w - pad * 2 - 2, 4);
    } else if (biome === 'Пустыня') {
      ctx.fillStyle = "rgba(120,90,40,0.25)";
      const n = 5 + Math.floor(rnd(1) * 5);
      for (let i = 0; i < n; i++) {
        const cx = px + pad + 3 + rnd(i * 2) * (w - pad * 2 - 6);
        const cy = py + pad + 3 + rnd(i * 2 + 1) * (h - pad * 2 - 6);
        ctx.fillRect(cx, cy, 1.5, 1.5);
      }
    } else if (biome === 'Осень') {
      ctx.strokeStyle = "rgba(60,40,20,0.25)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(px + w/2, py + h/2, Math.min(w,h)/3, rnd(1)*Math.PI, rnd(2)*Math.PI + Math.PI); ctx.stroke();
    } else if (biome === 'Весна') {
      ctx.fillStyle = "rgba(240,170,200,0.30)";
      ctx.fillRect(px + pad + 1, py + pad + 1, w - pad * 2 - 2, 4);
    }
    ctx.restore();
  },
  _drawEngravedSymbol(ctx, px, py, w, h, symbol) {
    const cx = px + w / 2, cy = py + h / 2, R = Math.min(w, h) * 0.30;
    ctx.save();
    ctx.beginPath(); this.roundRect(ctx, px + 3, py + 3, w - 6, h - 6, 8); ctx.clip();
    // тёмная высечка
    ctx.strokeStyle = 'rgba(20,14,8,0.40)'; ctx.lineWidth = 2.2;
    this._strokeSymbol(ctx, cx, cy, R, symbol);
    // светлая кромка
    ctx.strokeStyle = 'rgba(255,250,240,0.30)'; ctx.lineWidth = 1;
    this._strokeSymbol(ctx, cx, cy, R + 1.2, symbol);
    ctx.restore();
  },
  _strokeSymbol(ctx, cx, cy, R, symbol) {
    ctx.beginPath();
    if (symbol === 'diamond') {
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx + R, cy); ctx.lineTo(cx, cy + R); ctx.lineTo(cx - R, cy); ctx.closePath();
      ctx.moveTo(cx, cy - R * 0.5); ctx.lineTo(cx + R * 0.5, cy); ctx.lineTo(cx, cy + R * 0.5); ctx.lineTo(cx - R * 0.5, cy); ctx.closePath();
    } else if (symbol === 'rune') {
      // простая руна: вертикальная черта + две ветви
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.moveTo(cx, cy - R * 0.4); ctx.lineTo(cx - R * 0.6, cy - R * 0.1);
      ctx.moveTo(cx, cy + R * 0.1); ctx.lineTo(cx + R * 0.6, cy + R * 0.4);
    } else { // spiral
      for (let a = 0; a < Math.PI * 4; a += 0.2) {
        const rr = (a / (Math.PI * 4)) * R;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  },
  _stoneRnd(seed, n) {
    let x = (seed + n * 2654435761) >>> 0;
    x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
    return (x % 1000) / 1000;
  },
  _drawSlab(ctx, px, py, w, h, pad, fill1, fill2, seed) {
    const x = px + pad, y = py + pad, ww = w - pad * 2, hh = h - pad * 2;
    const r = Math.min(ww, hh) * 0.12;
    // основа — градиент по направлению света
    const L = this.lightFor(this.currentBiome);
    const g = ctx.createLinearGradient(
      x - L.lx * ww * 0.5, y - L.ly * hh * 0.5,
      x + ww + L.lx * ww * 0.5, y + hh + L.ly * hh * 0.5);
    g.addColorStop(0, fill1); g.addColorStop(1, fill2);
    ctx.fillStyle = g; this.roundRect(ctx, x, y, ww, hh, r); ctx.fill();
    // фаска: светлая грань сверху-слева
    ctx.save();
    ctx.beginPath(); this.roundRect(ctx, x, y, ww, hh, r); ctx.clip();
    const fg = ctx.createLinearGradient(x, y, x + ww * 0.5, y + hh * 0.5);
    fg.addColorStop(0, 'rgba(255,250,240,0.30)'); fg.addColorStop(0.5, 'rgba(255,250,240,0)');
    ctx.fillStyle = fg; ctx.fillRect(x, y, ww, hh);
    // тёмная грань снизу-справа
    const dg = ctx.createLinearGradient(x + ww, y + hh, x + ww * 0.5, y + hh * 0.5);
    dg.addColorStop(0, 'rgba(0,0,0,0.28)'); dg.addColorStop(0.5, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg; ctx.fillRect(x, y, ww, hh);
    ctx.restore();
    // сколы по углам (2-3 мелких)
    ctx.save();
    ctx.beginPath(); this.roundRect(ctx, x, y, ww, hh, r); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
    const chips = 2 + Math.floor(this._stoneRnd(seed, 5) * 2);
    for (let i = 0; i < chips; i++) {
      const cx = x + this._stoneRnd(seed, i * 3) * ww;
      const cy = y + this._stoneRnd(seed, i * 3 + 1) * hh;
      const a = this._stoneRnd(seed, i * 3 + 2) * Math.PI;
      const ln = ww * 0.12;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * ln, cy + Math.sin(a) * ln);
      ctx.stroke();
    }
    ctx.restore();
  },
  _drawPebble(ctx, px, py, w, h, pad, fill1, fill2, seed) {
    const cx = px + w / 2, cy = py + h / 2;
    const rx = w / 2 - pad, ry = h / 2 - pad;
    ctx.save();
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wob = 0.82 + this._stoneRnd(seed, i) * 0.30;
      const x = cx + Math.cos(a) * rx * wob;
      const y = cy + Math.sin(a) * ry * (1.05 - wob * 0.1);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    // градиент по направлению света
    const L = this.lightFor(this.currentBiome);
    const g = ctx.createRadialGradient(
      cx - L.lx * rx * 0.3, cy - L.ly * ry * 0.3, 1,
      cx + L.lx * rx * 0.3, cy + L.ly * ry * 0.3, Math.max(rx, ry));
    g.addColorStop(0, fill1); g.addColorStop(1, fill2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  },
  _drawStoneDetail(ctx, px, py, w, h, pad, b, seed) {
    const x = px + pad, y = py + pad, ww = w - pad * 2, hh = h - pad * 2;
    ctx.save();
    ctx.beginPath(); this.roundRect(ctx, x, y, ww, hh, Math.min(ww, hh) * 0.12); ctx.clip();
    // трещины
    const cracks = 3 + Math.floor(this._stoneRnd(seed, 11) * 3);
    ctx.strokeStyle = 'rgba(30,24,18,0.22)'; ctx.lineWidth = 1;
    for (let i = 0; i < cracks; i++) {
      let sx = x + this._stoneRnd(seed, 20 + i * 4) * ww;
      let sy = y + this._stoneRnd(seed, 21 + i * 4) * hh;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      const segs = 2 + Math.floor(this._stoneRnd(seed, 22 + i) * 2);
      let ang = this._stoneRnd(seed, 23 + i) * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        ang += (this._stoneRnd(seed, 30 + i * 3 + s) - 0.5) * 1.2;
        const len = ww * (0.15 + this._stoneRnd(seed, 31 + i * 3 + s) * 0.25);
        sx += Math.cos(ang) * len; sy += Math.sin(ang) * len;
        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    // крапинки
    const dots = 5 + Math.floor(this._stoneRnd(seed, 40) * 6);
    ctx.fillStyle = 'rgba(20,16,12,0.18)';
    for (let i = 0; i < dots; i++) {
      ctx.beginPath();
      ctx.arc(x + this._stoneRnd(seed, 50 + i) * ww, y + this._stoneRnd(seed, 60 + i) * hh, 0.8 + this._stoneRnd(seed, 70 + i) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  _drawLockGrooves(ctx, b, px, py, w, h, axis) {
    ctx.save();
    ctx.beginPath(); this.roundRect(ctx, px + 3, py + 3, w - 6, h - 6, Math.min(w, h) * 0.12); ctx.clip();
    const n = 4;
    if (axis === 'v') {
      const cx = px + w / 2;
      for (let i = 0; i < n; i++) {
        const gy = py + 8 + (h - 16) * (i / (n - 1));
        ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - w * 0.28, gy); ctx.lineTo(cx + w * 0.28, gy); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,250,240,0.25)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - w * 0.28, gy + 2); ctx.lineTo(cx + w * 0.28, gy + 2); ctx.stroke();
      }
    } else {
      const cy = py + h / 2;
      for (let i = 0; i < n; i++) {
        const gx = px + 8 + (w - 16) * (i / (n - 1));
        ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx, cy - h * 0.28); ctx.lineTo(gx, cy + h * 0.28); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,250,240,0.25)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(gx + 2, cy - h * 0.28); ctx.lineTo(gx + 2, cy + h * 0.28); ctx.stroke();
      }
    }
    ctx.restore();
  },
  _blockVisual(b) {
    const base = this.cellToPx(b.x, b.y);
    let px = base.px, py = base.py;
    if (this._animBlocks) {
      const a = this._animBlocks.find(z => z.b === b);
      if (a) {
        const k = a.ease;
        const offx = (a.tx - a.fx) * this.cellSize * k;
        const offy = (a.ty - a.fy) * this.cellSize * k;
        px += offx; py += offy;
      }
    }
    if (this._jitterOff && this._jitterOff.b === b) {
      if (this._jitterOff.axis === 'x') px += this._jitterOff.off;
      else py += this._jitterOff.off;
    }
    // Победа: MAIN уходит в проём вниз (Этап 1.4)
    if (b.type === 'MAIN' && this._victoryPlaying && this._victorySink) {
      py += this._victorySink * this.cellSize * (this.gridH); // уходит за низ
    }
    return { px, py };
  },
  _syncPx() { /* координаты берутся из b.x/b.y напрямую через cellToPx */ },
  _magnetPair(b) {
    const T = window.Levels.TYPES;
    const t = T[b.type];
    if (!t.magnet) return null;
    for (const o of this.blocks) {
      if (o === b || !T[o.type].magnet) continue;
      const ot = T[o.type];
      const overlapY = b.y < o.y + ot.h && b.y + t.h > o.y;
      const overlapX = b.x < o.x + ot.w && b.x + t.w > o.x;
      if (overlapX && (b.y + t.h === o.y || o.y + ot.h === b.y)) return o;
      if (overlapY && (b.x + t.w === o.x || o.x + ot.w === b.x)) return o;
    }
    return null;
  },
  drawHintGhost(b) {
    if (!this.hintDir) return;
    const ctx = this.ctx, t = Levels.TYPES[b.type];
    const { px, py } = this.cellToPx(b.x, b.y);
    const w = t.w * this.cellSize, h = t.h * this.cellSize, pad = 3;
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 220);
    // мягкая подсветка самого блока
    ctx.save();
    ctx.shadowColor = `rgba(255,225,150,${0.35 + 0.35 * pulse})`;
    ctx.shadowBlur = 16 + 10 * pulse;
    ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,225,150,${0.55 + 0.35 * pulse})`;
    this.roundRect(ctx, px + pad, py + pad, w - pad * 2, h - pad * 2, 8); ctx.stroke();
    ctx.restore();
    // призрак на целевой клетке
    const tx = b.x + this.hintDir.dx, ty = b.y + this.hintDir.dy;
    const gp = this.cellToPx(tx, ty);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.2 * pulse;
    ctx.fillStyle = "rgba(255,235,180,0.9)";
    this.roundRect(ctx, gp.px + pad, gp.py + pad, w - pad * 2, h - pad * 2, 8); ctx.fill();
    ctx.restore();
  },
  roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
});

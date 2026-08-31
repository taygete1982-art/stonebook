// ============================================================
//  Книга Камней — ядро игры (game.js): состояние, сейвы, загрузка.
//  Перенесено из engine.js дословно. Логика не изменена.
// ============================================================

const SAVE_VERSION = 3;

class Game {
  constructor() {
    this.canvas = null; this.ctx = null;
    this.gridW = Levels.GRID_W; this.gridH = Levels.GRID_H;
    this.cellSize = 0; this.boardPx = 0; this.offsetX = 0; this.offsetY = 0;

    this.blocks = [];
    this.traps = [];            // [{x,y,kind:'main'|'small'}]
    this.moves = 0;
    this.history = [];          // v2: [{ items: [{idx, oldX, oldY}] }]
    this.won = false;
    this.parMoves = null;
    this.solving = false;
    this.hintsUsed = 0;

    this.hintBlocks = []; this.hintTimer = null; this.hintDir = null;

    this.mode = 'campaign';
    this.currentBiome = 'KYOTO';
    this.selectedBiome = 'KYOTO';
    this.biomeConfig = null;

    this.currentLevelId = null;
    this.currentGarden = 1;

    this.dragBlock = null; this.dragStart = { x: 0, y: 0 };
    this.SWIPE_THRESHOLD = 30;

    // Анимация (Часть 3)
    this.animating = false;
    this._animList = [];        // [{ block, fromX, fromY, toX, toY, t0 }]
    this._animDur = 130;

    this.bgCanvas = document.createElement('canvas');
    this.bgCtx = this.bgCanvas.getContext('2d');
    this.trailsCanvas = document.createElement('canvas');
    this.trailsCtx = this.trailsCanvas.getContext('2d');
    this.platformCanvas = document.createElement('canvas');
    this.platformCtx = this.platformCanvas.getContext('2d');
    this.storage = new LocalStorageManager('stonebook_save');
    this.particles = new ParticleSystem();
    this.sound = new SoundManager();
    this.ambient = new AmbientManager();
    this.yandex = new YandexManager();
    this._lastFrame = 0;
    this._rafId = null;

    // Прогресс / валюта / кастомизация (Часть 5)
    this.ink = 0;
    this.titlesEarned = [];
    this.streak = 0;            // идеальные подряд
    this.skin = 'classic';
    this.pattern = 'none';
    this.soundOn = true;
    this.musicOn = true;
    this.ownedSkins = ['classic'];
    this.pages = {};            // мастерство страниц (Этап 2.2): { id: {best,cleared,mastery,perfect} }
    this.samsaraPage = 0;       // счётчик страниц Сансары (Этап 4.1)
    this.frame = 'none';        // рамка страницы (косметика, Этап 5.2)
    // Ежедневный вызов (Часть 6)
    this.daily = { date: null, won: false, moves: null };
    this.isDaily = false;
  }

  // ---------- ИНИЦИАЛИЗАЦИЯ ----------
  init() {
    console.log("[Engine] Инициализация ядра...");
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");

    document.getElementById("undoBtn").addEventListener("click", () => this.undo());
    document.getElementById("hintBtn").addEventListener("click", () => this.showHint());
    document.getElementById("menuBtn").addEventListener("click", () => this.showMenu());
    document.getElementById("nextLevelBtn").addEventListener("click", () => this.nextLevel());
    document.getElementById("replayBtn").addEventListener("click", () => this.replay());

    document.getElementById("startBtn").addEventListener("click", () => this.startFromIntro());
    document.getElementById("restartBtn").addEventListener("click", () => this.restartFromFinale());

    // Меню-книга (Этап 3.1): разделы TOC + закрытие
    const toc = document.getElementById("bookToc");
    if (toc) {
      toc.querySelectorAll(".toc-item").forEach(btn => {
        btn.addEventListener("click", () => this._openBookSection(btn.dataset.section));
      });
    }
    const closeBtn = document.getElementById("menuCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.hideMenu());

    this.mechHintEl = document.getElementById("mechHint");

    // Первый жест — запуск AudioContext
    const unlock = () => { this.sound.resume(); if (this.musicOn) this.ambient.start(); this.yandex.init(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); this.undo(); }
    });

    this.setBiome(this.currentBiome);
    this.resize();
    window.addEventListener("resize", () => this.resize());

    const saved = this.storage.load();
    if (saved && saved.saveVersion === SAVE_VERSION) {
      this.applyLoadedState(saved);
      if (this.currentLevelId == null) this.showIntro();
    } else {
      // Несовместимый/старый сейв — сбрасываем без ошибок
      if (saved) { console.log("[Engine] Старый сейв (v" + (saved.saveVersion || 1) + ") — сброс"); this.storage.clear(); }
      this.loadProgressOnly(saved);
      this.showIntro();
    }
    this.bindInput();
    this.startLoop();
  }

  // При старом сейве берём только прогресс (completed), остальное по умолчанию,
  // но СОХРАНЯЕМ ink/skins/soundOn/musicOn/daily (Этап 2 — миграция без потерь).
  loadProgressOnly(saved) {
    const completed = (saved && Array.isArray(saved.completedLevels)) ? saved.completedLevels : [];
    // миграция completedLevels -> pages.cleared
    const pages = {};
    for (const id of completed) pages[id] = { best: null, cleared: true, mastery: false, perfect: false };
    this.storage.save({
      saveVersion: SAVE_VERSION, lastLevelId: null, garden: 1, completedLevels: completed,
      ink: (saved && typeof saved.ink === 'number') ? saved.ink : 0,
      titlesEarned: (saved && Array.isArray(saved.titlesEarned)) ? saved.titlesEarned : [],
      streak: (saved && typeof saved.streak === 'number') ? saved.streak : 0,
      skin: (saved && saved.skin) ? saved.skin : 'classic',
      pattern: (saved && saved.pattern) ? saved.pattern : 'none',
      ownedSkins: (saved && Array.isArray(saved.ownedSkins)) ? saved.ownedSkins : ['classic'],
      soundOn: (saved && typeof saved.soundOn === 'boolean') ? saved.soundOn : true,
      musicOn: (saved && typeof saved.musicOn === 'boolean') ? saved.musicOn : true,
      daily: (saved && saved.daily) ? saved.daily : { date: null, won: false, moves: null },
      pages
    });
    // Миграция без потери: поднимаем сохранённые значения в рантайм (Этап 2)
    this.ink = (saved && typeof saved.ink === 'number') ? saved.ink : 0;
    this.titlesEarned = (saved && Array.isArray(saved.titlesEarned)) ? saved.titlesEarned : [];
    this.streak = (saved && typeof saved.streak === 'number') ? saved.streak : 0;
    this.skin = (saved && saved.skin) ? saved.skin : 'classic';
    this.pattern = (saved && saved.pattern) ? saved.pattern : 'none';
    this.ownedSkins = (saved && Array.isArray(saved.ownedSkins)) ? saved.ownedSkins : ['classic'];
    this.soundOn = (saved && typeof saved.soundOn === 'boolean') ? saved.soundOn : true;
    this.musicOn = (saved && typeof saved.musicOn === 'boolean') ? saved.musicOn : true;
    this.daily = (saved && saved.daily) ? saved.daily : { date: null, won: false, moves: null };
    this.pages = pages;
    this.frame = (saved && saved.frame) ? saved.frame : 'none';
    this.samsaraPage = (saved && typeof saved.samsaraPage === 'number') ? saved.samsaraPage : 0;
  }

  // ---------- ЦИКЛ АНИМАЦИИ ----------
  startLoop() {
    if (this._rafId) return;
    this._lastFrame = performance.now();
    const step = (now) => {
      const dt = (now - this._lastFrame) / 1000;
      this._lastFrame = now;
      const W = window.innerWidth, H = window.innerHeight;
      this.particles.update(dt, W, H);
      this._tickAnim(now);
      this.draw();
      this._rafId = requestAnimationFrame(step);
    };
    this._rafId = requestAnimationFrame(step);
  }

  // ---------- БИОМЫ ----------
  setBiome(biomeKey) {
    const prev = this.currentBiome;
    this.currentBiome = biomeKey;
    if (this.ambient) this.ambient.setBiome(biomeKey); // Часть 4: ветер/флейта под биом
    // Смена биома — мягкий ветровой сдвиг (Этап 5.1)
    if (prev && prev !== biomeKey && this.soundOn) this.sound.biomeShift();
    // Применение скина (Часть 5) переопределяет палитру, если выбран не классика
    const skinDef = window.Levels.SKINS.find(s => s.id === this.skin);
    if (skinDef && this.skin !== 'classic') {
      this.biomeConfig = {
        nameRu: (window.Levels.BIOMES[biomeKey] && window.Levels.BIOMES[biomeKey].nameRu) || (skinDef.name),
        sand: skinDef.sand, accent: skinDef.accent, atmo: (window.Levels.BIOMES[biomeKey] && window.Levels.BIOMES[biomeKey].atmo) || null
      };
    } else {
      this.biomeConfig = window.Levels.BIOMES[biomeKey] || window.Levels.BIOMES.KYOTO;
    }
    document.body.style.background = this.biomeConfig.sand[0];
    if (this.ctx) {
      this.renderBackgroundCache(window.innerWidth, window.innerHeight);
      this.renderPlatformCache(window.innerWidth, window.innerHeight);
      if (this.biomeConfig.atmo && this.biomeConfig.atmo.particles) {
        this.particles.init(this.biomeConfig.atmo.particles, window.innerWidth, window.innerHeight);
      }
      if (this.blocks.length) this.draw();
    }
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth, H = window.innerHeight;
    this.canvas.width = Math.floor(W * dpr); this.canvas.height = Math.floor(H * dpr);
    this.canvas.style.width = W + "px"; this.canvas.style.height = H + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // trailsCanvas — тот же размер и масштаб, что у основного (Часть 3)
    this.trailsCanvas.width = Math.floor(W * dpr); this.trailsCanvas.height = Math.floor(H * dpr);
    this.trailsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.trailsCtx.clearRect(0, 0, W, H);
    const margin = 40, maxW = W - 20, maxH = H - margin * 2;
    let bw = maxW, bh = bw * (this.gridH / this.gridW);
    if (bh > maxH) { bh = maxH; bw = bh * (this.gridW / this.gridH); }
    this.boardPx = bw; this.cellSize = bw / this.gridW;
    this.offsetX = (W - bw) / 2; this.offsetY = (H - bh) / 2;
    this.renderBackgroundCache(W, H);
    this.renderPlatformCache(W, H);
    if (this.blocks.length) this.draw();
  }

  // ---------- ЗАГРУЗКА УРОВНЯ ----------
  loadLevelById(id) {
    const lvl = Levels.getLevel(id);
    if (!lvl) { console.error("[Engine] Уровень id=" + id + " не найден"); return false; }
    this.currentLevelId = id;
    this.currentGarden = lvl.garden;
    this.isDaily = false;
    const blocks = Levels.parseLayout(lvl.layout);
    this.traps = Array.isArray(lvl.traps) ? lvl.traps.map(t => ({ ...t })) : [];
    this.setBiome(lvl.biome);
    const par = (typeof lvl.par === 'number') ? lvl.par : null;
    this.loadLevel(blocks, lvl.biome, par);
    this._showMechHintIfFirst(lvl.garden, id);
    return true;
  }

  loadLevel(data, biomeKey, presetPar) {
    if (biomeKey) this.setBiome(biomeKey);
    const copy = data.map(b => ({ type: b.type, x: b.x, y: b.y }));
    if (window.Solver.checkCollision(copy, this.gridW, this.gridH)) {
      console.error("[Engine] Уровень содержит пересечения!"); return false;
    }
    // Валидация: никто не стоит на своей ловушке
    for (const b of copy) {
      const t = window.Levels.TYPES[b.type];
      for (let dx = 0; dx < t.w; dx++)
        for (let dy = 0; dy < t.h; dy++)
          if (window.Solver.trapBlocks(this.traps, b.type, b.x + dx, b.y + dy)) {
            console.error("[Engine] Блок на ловушке при загрузке!"); return false;
          }
    }
    this.blocks = copy;
    this._syncPx(); // визуальные координаты = логическим
    this.moves = 0; this.history = []; this.won = false;
    this.parMoves = presetPar; this.solving = false; this.hintBlocks = []; this.hintDir = null;
    if (this.hintTimer) { clearInterval(this.hintTimer); this.hintTimer = null; }
    this.animating = false; this._animList = [];
    this.clearTrails(); // Часть 3: чистый песок при загрузке уровня
    this.updateUI(); this.hideWin();
    if (this.ctx) this.draw();
    this.saveState();

    if (this.parMoves === null) {
      this.solving = true;
      setTimeout(() => {
        try {
          const r = new window.Solver.KlotskiSolver().solve(this.blocks.map(b => ({ ...b })), this.gridW, this.gridH, Levels.EXIT_X, Levels.EXIT_Y, this.traps);
          if (r && r.solved) { this.parMoves = r.par; console.log("[Engine] Пар: " + this.parMoves); }
          else { console.error("[Engine] ОШИБКА: Уровень нерешаем!"); this.won = true; }
        } catch (e) { console.error(e); }
        this.solving = false; this.updateUI();
      }, 100);
    }
    return true;
  }

  // Подсказка механики главы (Этап 2.3) — нейтральная строка, исчезает после первого хода
  _mechHintFor(garden) {
    switch (garden) {
      case 2: return 'Этот камень ходит только вдоль пазов';
      case 3: return 'Идол стоит недвижимо — обойди его';
      case 4: return 'Руны тянутся друг к другу';
      case 5: return 'Запретные клетки держат камень';
      default: return null;
    }
  }
  _showMechHintIfFirst(garden, levelId) {
    if (!this.mechHintEl) return;
    const first = window.Levels.CAMPAIGN.filter(l => l.garden === garden).sort((a, b) => a.id - b.id)[0];
    const txt = this._mechHintFor(garden);
    if (first && first.id === levelId && txt) {
      this.mechHintEl.textContent = txt;
      this.mechHintEl.classList.remove('hidden');
      this._mechHintActive = true;
    } else {
      this.mechHintEl.classList.add('hidden');
      this._mechHintActive = false;
    }
  }
  _hideMechHint() {
    if (this.mechHintEl && this._mechHintActive) {
      this.mechHintEl.classList.add('hidden');
      this._mechHintActive = false;
    }
  }

  applyLoadedState(saved) {
    if (saved.saveVersion !== SAVE_VERSION) { this.storage.clear(); const f = Levels.CAMPAIGN[0]; this.loadLevelById(f.id); return; }
    const copy = saved.blocks.map(b => ({ type: b.type, x: b.x, y: b.y }));
    if (window.Solver.checkCollision(copy, this.gridW, this.gridH)) {
      this.storage.clear(); const f = Levels.CAMPAIGN[0]; this.loadLevelById(f.id); return;
    }
    this.blocks = copy;
    this.traps = Array.isArray(saved.traps) ? saved.traps.map(t => ({ ...t })) : [];
    this._syncPx();
    this.moves = saved.moves || 0;
    this.history = Array.isArray(saved.history) ? saved.history.map(h => ({ items: (h.items || []).map(it => ({ ...it })) })) : [];
    this.parMoves = (typeof saved.parMoves === 'number') ? saved.parMoves : null;
    this.hintsUsed = saved.hintsUsed || 0;
    if (saved.biome) this.setBiome(saved.biome);
    if (typeof saved.lastLevelId === 'number') this.currentLevelId = saved.lastLevelId;
    if (typeof saved.garden === 'number') this.currentGarden = saved.garden;
    this.ink = saved.ink || 0;
    this.titlesEarned = Array.isArray(saved.titlesEarned) ? saved.titlesEarned : [];
    this.streak = saved.streak || 0;
    this.skin = saved.skin || 'classic';
    this.pattern = saved.pattern || 'none';
    this.soundOn = (typeof saved.soundOn === 'boolean') ? saved.soundOn : true;
    this.sound.setEnabled(this.soundOn);
    this.musicOn = (typeof saved.musicOn === 'boolean') ? saved.musicOn : true;
    if (saved.daily) this.daily = saved.daily; else this.daily = { date: null, won: false, moves: null };
    if (saved.pages && typeof saved.pages === 'object') this.pages = saved.pages; else this.pages = {};
    if (Array.isArray(saved.ownedSkins)) this.ownedSkins = saved.ownedSkins; else this.ownedSkins = ['classic'];
    this.samsaraPage = (typeof saved.samsaraPage === 'number') ? saved.samsaraPage : 0;
    this.frame = (saved.frame && typeof saved.frame === 'string') ? saved.frame : 'none';
    this.won = false; this.updateUI(); this.hideWin();
    if (this.ctx) this.draw();
  }

  // Прогресс: lastLevelId + список пройденных
  saveState() {
    const prev = this.storage.load() || {};
    const completed = Array.isArray(prev.completedLevels) ? prev.completedLevels : [];
    this.storage.save({
      saveVersion: SAVE_VERSION,
      lastLevelId: this.currentLevelId,
      garden: this.currentGarden,
      completedLevels: completed,
      blocks: this.blocks.map(b => ({ type: b.type, x: b.x, y: b.y })),
      moves: this.moves,
      history: this.history.map(h => ({ items: h.items.map(it => ({ idx: it.idx, oldX: it.oldX, oldY: it.oldY })) })),
      parMoves: this.parMoves,
      hintsUsed: this.hintsUsed,
      biome: this.currentBiome,
      mode: this.mode,
      traps: this.traps.map(t => ({ ...t })),
      ink: this.ink,
      titlesEarned: this.titlesEarned,
      streak: this.streak,
      skin: this.skin,
      pattern: this.pattern,
      soundOn: this.soundOn,
      musicOn: this.musicOn,
      daily: this.daily,
      pages: this.pages,
      ownedSkins: this.ownedSkins,
      samsaraPage: this.samsaraPage,
      frame: this.frame
    });
  }
  markCompleted(id) {
    const prev = this.storage.load() || {};
    const completed = Array.isArray(prev.completedLevels) ? prev.completedLevels : [];
    if (!completed.includes(id)) completed.push(id);
    this.storage.save({ ...prev, completedLevels: completed });
    this._recordPage(id);
    this._checkTitles(completed);
  }

  // Мастерство страницы (Этап 2.2): best / cleared / mastery / perfect
  _recordPage(id) {
    const prev = this.storage.load() || {};
    const pages = (prev.pages && typeof prev.pages === 'object') ? prev.pages : {};
    const p = pages[id] || { best: null, cleared: false, mastery: false, perfect: false };
    p.cleared = true;
    if (p.best == null || this.moves < p.best) p.best = this.moves;
    const par = this.parMoves;
    if (par != null) {
      p.mastery = (p.best != null && p.best <= par + 3);
      p.perfect = (this.moves === par && this.hintsUsed === 0);
    }
    pages[id] = p;
    this.storage.save({ ...prev, pages });
  }

  // ---------- ТИТУЛЫ (Часть 5) ----------
  _checkTitles(completed) {
    const earned = this.titlesEarned.slice();
    const perfectCount = this._perfectCount();
    const tryEarn = (tid) => { if (!earned.includes(tid)) { earned.push(tid); } }; // тост убран (Этап 5.3): показ только в Книге
    if (completed.length >= 1) tryEarn('uch');
    if (completed.length >= 10) tryEarn('mon');
    if (perfectCount >= 5) tryEarn('mas');
    if (completed.length >= 52) tryEarn('sen');
    if (this.streak >= 10) tryEarn('pat');
    this.titlesEarned = earned;
  }
  _perfectCount() {
    const p = this.storage.load();
    if (p && p.pages) return Object.values(p.pages).filter(x => x.perfect).length;
    return 0;
  }

  // ---------- РЕНДЕРИНГ ----------
}

window.addEventListener("DOMContentLoaded", () => {
  const game = new Game();
  game.init();
  window.game = game;
});
window.Game = Game; // экспорт для отладки/тестов

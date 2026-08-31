// ============================================================
//  Книга Камней — UI/меню/победа (ui.js). Дословно из engine.js.
//  Расширяет Game.prototype. После game.js.
// ============================================================
Object.assign(Game.prototype, {
  undo() {
    if (this.won) return;
    if (this.history.length === 0) return;
    const last = this.history.pop();
    for (const it of last.items) {
      const b = this.blocks[it.idx];
      if (b) { b.x = it.oldX; b.y = it.oldY; }
    }
    this.moves = Math.max(0, this.moves - last.items.length);
    // отмена идеального прохождения при сбросе хода не считается (streak меняется только при победе/сбросе уровня)
    this.updateUI(); this.saveState(); this.draw();
  },
  replay() {
    const prev = this.storage.load() || {};
    this.storage.save({ ...prev, streak: 0 });
    this.hintsUsed = 0; this.streak = 0;
    if (this.isDaily) { this.startDaily(); return; }
    if (this.currentLevelId != null) this.loadLevelById(this.currentLevelId);
    else if (this.mode === 'samsara') this.generateSamsara();
    else this.loadLevel(Levels.LEVEL_1, this.currentBiome);
  },
  nextLevel() {
    this.hideWin();
    if (this.isDaily) {
      this.isDaily = false;
      const p = this.storage.load() || {};
      const done = p.completedLevels || [];
      const nxt = Levels.CAMPAIGN.find(l => !done.includes(l.id)) || Levels.CAMPAIGN[0];
      this.loadLevelById(nxt.id);
      return;
    }
    if (this.mode !== 'campaign') { if (this.mode === 'samsara') this.generateSamsara(); return; }
    const sorted = Levels.CAMPAIGN.slice().sort((a, b) => a.id - b.id);
    const idx = sorted.findIndex(l => l.id === this.currentLevelId);
    if (idx >= 0 && idx < sorted.length - 1) {
      const next = sorted[idx + 1];
      if (next.garden !== this.currentGarden) this._showChapterTransition(next);
      else this.loadLevelById(next.id);
    } else {
      this.showFinale();
    }
  },
  _showChapterTransition(next) {
    if (this._chapterTransitionActive) return;
    this._chapterTransitionActive = true;
    const titleEl = document.getElementById("chapterTitle");
    const lineEl = document.getElementById("chapterLine");
    const biomeName = (Levels.BIOMES[next.biome] && Levels.BIOMES[next.biome].nameRu) || '';
    if (titleEl) titleEl.textContent = `Глава ${next.garden} — ${biomeName}`;
    if (lineEl) lineEl.textContent = Levels.CHAPTER_LINES[next.garden] || '';
    const screen = document.getElementById("chapterScreen");
    if (screen) screen.classList.remove("hidden");
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      this._chapterTransitionActive = false;
      if (this._chapterTimer) { clearTimeout(this._chapterTimer); this._chapterTimer = null; }
      if (screen) screen.classList.add("hidden");
      this.loadLevelById(next.id);
    };
    this._chapterTimer = setTimeout(finish, 2500);
    if (screen) {
      const onClick = () => { screen.removeEventListener("click", onClick); finish(); };
      screen.addEventListener("click", onClick);
    }
  },
  updateUI() {
    const movesEl = document.getElementById("moves");
    const parEl = document.getElementById("parMoves");
    const gardenEl = document.getElementById("gardenInfo");
    if (movesEl) movesEl.textContent = this.moves;
    if (parEl) {
      parEl.textContent = (this.parMoves === null) ? "?" : this.parMoves;
      if (this.parMoves !== null && this.moves === this.parMoves) parEl.classList.add("reached-par");
      else parEl.classList.remove("reached-par");
    }
    if (gardenEl) {
      const total = Levels.getTotal();
      const pos = Levels.CAMPAIGN.slice().sort((a,b)=>a.id-b.id).findIndex(l => l.id === this.currentLevelId);
      const pageInfo = document.getElementById("pageInfo");
      const biomeName = (this.biomeConfig && this.biomeConfig.nameRu) || '';
      if (this.isDaily) {
        const d = this.daily || {};
        gardenEl.textContent = `Страница дня · «${d.name || ''}»`;
        if (pageInfo) pageInfo.textContent = '';
      } else if (this.mode === 'samsara') {
        const n = (this.samsaraPage || 0);
        gardenEl.textContent = `Сансара · Страница ${n}`;
        if (pageInfo) pageInfo.textContent = '';
      } else {
        const lvl = Levels.getLevel(this.currentLevelId);
        gardenEl.textContent = lvl ? lvl.nameRu : biomeName;
        if (pageInfo) pageInfo.textContent = `глава ${this.currentGarden} · страница ${pos >= 0 ? pos + 1 : 1}/${total}`;
      }
    }
    const undoBtn = document.getElementById("undoBtn");
    if (undoBtn) undoBtn.disabled = this.history.length === 0;
  },
  showHint() {
    if (this.won || this.animating) return;
    this.hintsUsed++; this.saveState();
    this.sound.hint();
    setTimeout(() => {
      const hint = new window.Solver.KlotskiSolver().getHint(this.blocks.map(b => ({ ...b })), this.gridW, this.gridH, Levels.EXIT_X, Levels.EXIT_Y, this.traps);
      if (!hint) { console.log("[Hint] Путь не найден."); return; }
      const target = this.blocks[hint.blockIndex];
      if (!target) return;
      this.hintBlocks = [target];
      this.hintDir = { dx: hint.dx, dy: hint.dy };
      // пара магнитов подсвечивается целиком
      if (hint.pairIndex != null && this.blocks[hint.pairIndex]) this.hintBlocks.push(this.blocks[hint.pairIndex]);
      this.draw();
      if (this.hintTimer) clearInterval(this.hintTimer);
      this.hintTimer = setInterval(() => { if (this.hintBlocks.length) this.draw(); }, 60);
      setTimeout(() => { clearInterval(this.hintTimer); this.hintTimer = null; this.hintBlocks = []; this.hintDir = null; this.draw(); }, 2000);
    }, 50);
  },
  showMenu() {
    const m = document.getElementById("menu");
    if (m) m.classList.remove("hidden");
    // открываем последний используемый раздел или "chapters"
    this._openBookSection(this._lastBookSection || 'chapters');
  },
  hideMenu() { const m = document.getElementById("menu"); if (m) m.classList.add("hidden"); },
  _openBookSection(section) {
    this._lastBookSection = section;
    const content = document.getElementById("bookContent");
    if (!content) return;
    // подсветка TOC
    document.querySelectorAll("#bookToc .toc-item").forEach(b => b.classList.toggle("active", b.dataset.section === section));
    if (section === 'continue') this._renderContinue(content);
    else if (section === 'chapters') this._renderChapters(content);
    else if (section === 'samsara') this._renderSamsara(content);
    else if (section === 'daily') this._renderDaily(content);
    else if (section === 'book') this._renderBook(content);
    else if (section === 'settings') this._renderSettings(content);
  },
  _renderContinue(content) {
    const p = this.storage.load() || {};
    const done = p.completedLevels || [];
    const all = Levels.CAMPAIGN.slice().sort((a, b) => a.id - b.id);
    const next = all.find(l => !done.includes(l.id)) || all[all.length - 1];
    content.innerHTML = `<h2 class="book-h">Продолжить</h2>
      <p class="book-p">Следующая страница: <b>Глава ${next.garden} — ${Levels.BIOMES[next.biome].nameRu}</b>, «${next.nameRu}» (пар ${next.par}).</p>
      <button class="book-btn book-btn-primary" id="contBtn">Открыть страницу</button>`;
    content.querySelector("#contBtn").addEventListener("click", () => { this.hideMenu(); this.loadLevelById(next.id); });
  },
  _renderChapters(content) {
    const p = this.storage.load() || {};
    const pages = p.pages || {};
    const completed = p.completedLevels || [];
    let html = `<h2 class="book-h">Главы</h2>`;
    for (let g = 1; g <= 7; g++) {
      const gl = Levels.getGarden(g);
      const biome = Levels.BIOMES[gl[0].biome].nameRu;
      html += `<div class="chapter-block"><div class="chapter-name">Глава ${g} — ${biome}</div><div class="chapter-pages">`;
      for (const l of gl.sort((a, b) => a.id - b.id)) {
        const pg = pages[l.id] || {};
        const seal = pg.perfect ? 'seal-perfect' : pg.mastery ? 'seal-mastery' : pg.cleared ? 'seal-cleared' : 'seal-none';
        html += `<button class="page-chip ${seal}" data-id="${l.id}" title="${l.nameRu} (пар ${l.par})">
          <span class="chip-name">${l.nameRu}</span>
          <span class="chip-seal"></span></button>`;
      }
      html += `</div></div>`;
    }
    content.innerHTML = html;
    content.querySelectorAll(".page-chip").forEach(btn => {
      btn.addEventListener("click", () => { this.hideMenu(); this.loadLevelById(parseInt(btn.dataset.id, 10)); });
    });
  },
  _renderSamsara(content) {
    const p = this.storage.load() || {};
    const n = (p.samsaraPage || 0);
    content.innerHTML = `<h2 class="book-h">Сансара</h2>
      <p class="book-p">Бесконечная книга. Прочитано страниц: <b>${n}</b>.</p>
      <button class="book-btn book-btn-primary" id="samBtn">Открыть страницу Сансары</button>`;
    content.querySelector("#samBtn").addEventListener("click", () => { this.hideMenu(); this.mode = 'samsara'; this.generateSamsara(); });
  },
  _renderDaily(content) {
    const key = this._todayKey();
    const identity = this._dailyIdentity(key);
    const p = this.storage.load() || {};
    const d = p.daily || {};
    const played = d.date === key;
    const parTxt = (d.par != null) ? `, пар ${d.par}` : '';
    const bestTxt = (played && d.moves != null) ? `, лучший ${d.moves}` : '';
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
    content.innerHTML = `<h2 class="book-h">Страница дня</h2>
      <p class="book-p">Страница ${identity.dayNumber} · «${identity.name}» · ${dateStr}${parTxt}${played ? ` — сыграно${bestTxt}. Повтор — тренировка.` : ' — страница ждёт тебя.'}</p>
      <button class="book-btn book-btn-primary" id="dailyBtn2">Открыть страницу дня</button>`;
    content.querySelector("#dailyBtn2").addEventListener("click", () => { this.hideMenu(); this.startDaily(); });
  },
  _renderBook(content) {
    const p = this.storage.load() || {};
    const pages = p.pages || {};
    const completed = p.completedLevels || [];
    const perfectCount = Object.values(pages).filter(x => x.perfect).length;
    const gardensDone = new Set(completed.map(id => { const l = Levels.getLevel(id); return l ? l.garden : null; }).filter(Boolean)).size;
    const total = Levels.getTotal();
    let html = `<h2 class="book-h">Книга</h2>
      <p class="book-p">Страниц пройдено: <b>${completed.length}/${total}</b> · Печатей совершенства: <b>${perfectCount}</b> · Глав завершено: <b>${gardensDone}/7</b> · Чернила: <b>${this.ink}</b></p>
      <div class="ws-sub">Скины песка:</div><div class="ws-grid">`;
    for (const s of window.Levels.SKINS) {
      const owned = s.price === 0 || this._ownedSkin(s.id);
      const active = this.skin === s.id;
      const label = owned ? (active ? "✓ " + s.name : s.name) : `${s.name} (${s.price} ink)`;
      html += `<button class="ws-btn ${active ? 'active' : ''}" data-skin="${s.id}" ${owned ? '' : 'data-buy="1"'}>${label}</button>`;
    }
    html += `</div><div class="ws-sub">Узор на MAIN:</div><div class="ws-grid">`;
    const patNames = { none: 'Нет', spiral: 'Спираль', diamond: 'Ромб', rune: 'Руна' };
    for (const pat of window.Levels.PATTERNS) {
      html += `<button class="ws-btn ${this.pattern === pat ? 'active' : ''}" data-pattern="${pat}">${patNames[pat]}</button>`;
    }
    html += `</div><div class="ws-sub">Рамки страниц (косметика):</div><div class="ws-grid">`;
    const frames = [{ id: 'none', name: 'Нет' }, { id: 'vine', name: 'Лоза', price: 5 }, { id: 'rune', name: 'Руны', price: 8 }];
    const ownedFrames = (p.ownedFrames) || ['none'];
    for (const fr of frames) {
      const owned = fr.price === 0 || ownedFrames.includes(fr.id);
      const active = (p.frame || 'none') === fr.id;
      const label = owned ? (active ? "✓ " + fr.name : fr.name) : `${fr.name} (${fr.price} ink)`;
      html += `<button class="ws-btn ${active ? 'active' : ''}" data-frame="${fr.id}" ${owned ? '' : 'data-buyframe="1"'}>${label}</button>`;
    }
    html += `</div>`;
    content.innerHTML = html;
    content.querySelectorAll("[data-skin]").forEach(btn => btn.addEventListener("click", () => {
      const id = btn.dataset.skin; if (btn.dataset.buy) this._buySkin(id); else this._selectSkin(id); this._renderBook(content);
    }));
    content.querySelectorAll("[data-pattern]").forEach(btn => btn.addEventListener("click", () => { this._selectPattern(btn.dataset.pattern); this._renderBook(content); }));
    content.querySelectorAll("[data-frame]").forEach(btn => btn.addEventListener("click", () => {
      const id = btn.dataset.frame;
      if (btn.dataset.buyframe) {
        const fr = frames.find(f => f.id === id);
        if (this.ink >= fr.price && fr.price > 0) { this.ink -= fr.price; const pp = this.storage.load() || {}; const of = pp.ownedFrames || ['none']; if (!of.includes(id)) of.push(id); this.storage.save({ ...pp, ink: this.ink, ownedFrames: of, frame: id }); }
        else return;
      } else { const pp = this.storage.load() || {}; this.storage.save({ ...pp, frame: id }); }
      this._renderBook(content);
    }));
  },
  _renderSettings(content) {
    content.innerHTML = `<h2 class="book-h">Настройки</h2>
      <button class="book-btn" id="setReset">Сбросить страницу</button>
      <button class="book-btn" id="setSound">Звук: ${this.soundOn ? 'вкл' : 'выкл'}</button>
      <button class="book-btn" id="setMusic">Музыка: ${this.musicOn ? 'вкл' : 'выкл'}</button>`;
    content.querySelector("#setReset").addEventListener("click", () => { this.replay(); this.hideMenu(); });
    content.querySelector("#setSound").addEventListener("click", () => { this.toggleSound(); this._renderSettings(content); });
    content.querySelector("#setMusic").addEventListener("click", () => { this.toggleMusic(); this._renderSettings(content); });
  },
  selectMode(mode) { this.mode = mode; },
  selectBiome(key) { this.selectedBiome = key; },
  _ownedSkin(id) {
    const p = this.storage.load();
    const owned = (p && p.ownedSkins) ? p.ownedSkins : ['classic'];
    return owned.includes(id);
  },
  _buySkin(id) {
    const def = window.Levels.SKINS.find(s => s.id === id);
    if (!def) return;
    if (this.ink < def.price) return;
    this.ink -= def.price;
    const p = this.storage.load() || {};
    const owned = (p.ownedSkins) ? p.ownedSkins.slice() : ['classic'];
    if (!owned.includes(id)) owned.push(id);
    this.storage.save({ ...p, ink: this.ink, ownedSkins: owned });
    this._selectSkin(id);
  },
  _selectSkin(id) {
    this.skin = id;
    const p = this.storage.load() || {};
    this.storage.save({ ...p, skin: id });
    this.setBiome(this.currentBiome);
  },
  _selectPattern(id) {
    this.pattern = id;
    const p = this.storage.load() || {};
    this.storage.save({ ...p, pattern: id });
    this.draw();
  },
  startFromMenu() {
    this.hideMenu();
    if (this.mode === 'samsara') this.generateSamsara();
    else { const f = Levels.CAMPAIGN[0]; this.loadLevelById(f.id); }
  },
  generateSamsara() {
    this.showLoader(true);
    const page = (this.samsaraPage || 0);
    let target = 60, tol = 30;
    if (page <= 4)      { target = 40; tol = 10; }
    else if (page <= 9) { target = 50; tol = 10; }
    else if (page <= 19){ target = 65; tol = 15; }
    else if (page <= 39){ target = 85; tol = 15; }
    else                { target = 100; tol = 20; }
    setTimeout(() => {
      try {
        const rng = this._mulberry32((this.samsaraPage || 0) + 777);
        let gen = window.Solver.generateLevel(target, tol, 300, rng);
        if (!gen) gen = window.Solver.generateLevel(60, 30, 200, rng);
        this.showLoader(false);
        if (!gen) { this.loadLevelById(Levels.CAMPAIGN[0].id); return; }
        this.mode = 'samsara'; this.currentLevelId = null; this.isDaily = false;
        const blocks = Levels.parseLayout(gen.layout);
        this.traps = [];
        this.loadLevel(blocks, this.selectedBiome, gen.par);
      } catch (e) { this.showLoader(false); this.loadLevelById(Levels.CAMPAIGN[0].id); }
    }, 50);
  },
  showLoader(on) { const l = document.getElementById("loader"); if (l) l.classList.toggle("hidden", !on); },
  _beginVictory() {
    if (this._victoryPlaying) return;
    this._victoryPlaying = true;
    this.animating = true;
    this.sound.move(); // лёгкий стук прибытия
    const main = this.blocks.find(b => b.type === 'MAIN');
    if (!main) { this.animating = false; this._victoryPlaying = false; this.showWin(); return; }
    // 150мс пауза + пыль у кромки
    setTimeout(() => {
      this._spawnVictoryDust(main);
      // 300мс рост свечения врат
      const t0 = performance.now();
      const grow = (t) => {
        const k = (t - t0) / 300;
        if (k >= 1) { this._gateGlow = 0.9; this._tickVictoryStep2(main); return; }
        this._gateGlow = 0.18 + k * 0.72;
        this.draw();
        requestAnimationFrame(grow);
      };
      requestAnimationFrame(grow);
    }, 150);
  },
  _tickVictoryStep2(main) {
    // 500мс MAIN уходит в проём вниз с растворением
    const t0 = performance.now();
    const fromY = this._blockVisual(main).py;
    const cs = this.cellSize;
    const sink = (t) => {
      const k = (t - t0) / 500;
      if (k >= 1) {
        this._victorySink = 1; this._victoryAlpha = 0;
        this.sound.win(); // колокол
        this._finishVictory();
        return;
      }
      this._victorySink = k;
      this._victoryAlpha = 1 - k;
      this.draw();
      requestAnimationFrame(sink);
    };
    requestAnimationFrame(sink);
  },
  _spawnVictoryDust(main) {
    const { px, py } = this._blockVisual(main);
    const w = Levels.TYPES.MAIN.w * this.cellSize;
    const cx = px + w / 2, cy = py + w / 2;
    for (let i = 0; i < 14; i++) {
      this.particles.parts.push({
        x: cx + (Math.random() - 0.5) * w, y: py + w,
        vy: 10 + Math.random() * 20, vx: (Math.random() - 0.5) * 30,
        size: 1.5 + Math.random() * 2, phase: Math.random() * 6.28, rot: 0, vr: 0,
        sway: 1, color: 'rgba(220,210,190,0.6)'
      });
    }
  },
  _finishVictory() {
    this.animating = false;
    this._victoryPlaying = false;
    this._victorySink = 0; this._victoryAlpha = 1;
    // won ставит showWin(); здесь только сбрасываем анимационные флаги
    this.showWin();
  },
  showWin() {
    if (this.won) return;
    this.won = true;
    const perfect = (this.parMoves !== null && this.moves === this.parMoves && this.hintsUsed === 0);
    const prev = this.storage.load() || {};
    // streak (идеальные подряд)
    if (perfect) {
      this.streak = (prev.streak || 0) + 1;
      const pc = (prev.perfectCount || 0) + 1;
      this.storage.save({ ...prev, streak: this.streak, perfectCount: pc });
      this._checkTitles((prev.completedLevels || []));
    } else {
      this.streak = 0;
      this.storage.save({ ...prev, streak: 0 });
    }
    if (this.currentLevelId != null) this.markCompleted(this.currentLevelId);
    // Валюта: совершенство +2, мастерство +1 (Этап 5.2)
    if (!this.isDaily && this.parMoves != null) {
      if (this.moves === this.parMoves && this.hintsUsed === 0) this.ink += 2;      // perfect
      else if (this.moves <= this.parMoves + 3) this.ink += 1;                     // mastery
    }
    // Сансара: инкремент счётчика страниц (Этап 4.1)
    if (this.mode === 'samsara' && !this.isDaily) {
      this.samsaraPage = (this.samsaraPage || 0) + 1;
      const sp = this.storage.load() || {};
      this.storage.save({ ...sp, samsaraPage: this.samsaraPage });
    }

    // Ежедневный вызов: первая победа дня — запись + ink +2; повтор — тренировка
    if (this.isDaily) {
      const today = this._todayKey();
      const d = this.daily || {};
      if (d.date !== today) {
        this.daily = { date: today, won: true, moves: this.moves };
        this.ink += 2;
        const p = this.storage.load() || {};
        this.storage.save({ ...p, daily: this.daily });
      } else {
        // тренировка — результат не пишем, показываем оверлей
        const overlay = document.getElementById("winOverlay");
        if (overlay) {
          overlay.classList.remove("hidden");
          document.getElementById("winTitle").textContent = "Тренировка";
          document.getElementById("winStats").textContent = "Сегодня уже сыграно. Результат не записывается.";
        }
        this.saveState();
        return; // никакого гонга/лидерборда/перезаписи заголовка
      }
    }

    this.sound.win();
    this.yandex.submitScore(this.moves);

    const overlay = document.getElementById("winOverlay");
    const title = document.getElementById("winTitle");
    const stats = document.getElementById("winStats");
    const seal = document.getElementById("winSeal");
    const page = overlay ? overlay.querySelector(".win-page") : null;
    if (page) page.className = "win-page frame-" + (this.frame || 'none');
    if (stats) {
      const parTxt = (this.parMoves != null) ? ` (Идеал: ${this.parMoves})` : '';
      const best = (prev.pages && prev.pages[this.currentLevelId] && prev.pages[this.currentLevelId].best != null) ? ` · лучший: ${prev.pages[this.currentLevelId].best}` : '';
      stats.textContent = `Пройдено за ${this.moves} ходов${parTxt}${best}` + (this.isDaily ? ' • Испытание дня' : '');
    }
    if (title) {
      if (this.parMoves !== null && this.moves === this.parMoves && this.hintsUsed === 0) title.textContent = "Идеально — дзен достигнут";
      else if (this.hintsUsed > 0) title.textContent = "Гармония достигнута";
      else title.textContent = "Гармония достигнута";
    }
    // Рисованная печать (Этап 3.3): анимация штампа 200мс
    if (seal) {
      let sealCls = 'seal-none';
      if (this.parMoves !== null && this.moves === this.parMoves && this.hintsUsed === 0) sealCls = 'seal-perfect';
      else if (this.parMoves !== null && this.moves <= this.parMoves + 3) sealCls = 'seal-mastery';
      else sealCls = 'seal-cleared';
      seal.className = 'win-seal stamp ' + sealCls;
      // перезапуск анимации
      seal.style.animation = 'none'; void seal.offsetWidth; seal.style.animation = '';
    }
    if (this.isDaily && this.daily.date === this._todayKey() && (this.storage.load().daily || {}).won && (this.storage.load().daily || {}).moves !== this.moves) {
      // не показываем оверлей тренировки отдельно; инфо в stats
    }
    this.hideIntro();
    if (overlay) overlay.classList.remove("hidden");
    this.saveState();
  },
  hideWin() { const o = document.getElementById("winOverlay"); if (o) o.classList.add("hidden"); },
  toggleSound() {
    this.soundOn = !this.soundOn;
    this.sound.setEnabled(this.soundOn);
    if (this.soundOn) { this.sound.resume(); this.sound.move(); }
    const p = this.storage.load() || {};
    this.storage.save({ ...p, soundOn: this.soundOn });
  },
  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicOn) this.ambient.start(); else this.ambient.stop();
    const mb = document.getElementById("musicBtn");
    if (mb) mb.textContent = this.musicOn ? "Музыка: вкл" : "Музыка: выкл";
    const p = this.storage.load() || {};
    this.storage.save({ ...p, musicOn: this.musicOn });
  },
  _todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  },
  _mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  startDaily() {
    this.hideMenu();
    this.mode = 'campaign'; this.isDaily = true;
    const key = this._todayKey();
    const identity = this._dailyIdentity(key);
    this.daily = { ...this.daily, dayNumber: identity.dayNumber, name: identity.name, date: key };
    const p = this.storage.load() || {};
    this.storage.save({ ...p, daily: this.daily });
    const seed = parseInt(key, 10);
    const rng = this._mulberry32(seed);
    this.showLoader(true);
    setTimeout(() => {
      try {
        const gen = window.Solver.generateLevel(110, 30, 400, rng);
        this.showLoader(false);
        if (!gen) { this.loadLevelById(Levels.CAMPAIGN[0].id); this.isDaily = false; return; }
        const blocks = Levels.parseLayout(gen.layout);
        this.currentLevelId = null;
        this.traps = [];
        this.daily.par = gen.par;
        const dp = this.storage.load() || {};
        this.storage.save({ ...dp, daily: { ...this.daily, par: gen.par } });
        this.loadLevel(blocks, this.selectedBiome, gen.par);
      } catch (e) { this.showLoader(false); this.loadLevelById(Levels.CAMPAIGN[0].id); this.isDaily = false; }
    }, 50);
  },
  _dailyIdentity(key) {
    const dayNumber = Math.floor((Date.now() - Date.UTC(2024, 0, 1)) / 86400000) + 1;
    const rng = this._mulberry32(parseInt(key, 10));
    const adj = window.Levels.DAILY_ADJ || [];
    const noun = window.Levels.DAILY_NOUN || [];
    const name = (adj.length ? adj[Math.floor(rng() * adj.length)] : '') + ' ' + (noun.length ? noun[Math.floor(rng() * noun.length)] : '');
    return { dayNumber, name };
  },
  _toastTitle(tid) {
    const def = window.Levels.TITLES.find(t => t.id === tid);
    if (!def) return;
    let toast = document.getElementById("titleToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "titleToast"; toast.className = "title-toast hidden";
      document.body.appendChild(toast);
    }
    toast.textContent = `Новый титул: ${def.name}`;
    toast.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2500);
  },
  showIntro() {
    const screen = document.getElementById("introScreen");
    const titleEl = document.getElementById("introTitle");
    const textEl = document.getElementById("introText");
    if (window.Levels.INTRO) {
      if (titleEl) titleEl.textContent = window.Levels.INTRO.title;
      if (textEl) textEl.textContent = window.Levels.INTRO.text;
    }
    // Тихая режиссура: один звук камня о камень при появлении интро
    if (this.soundOn && this.sound) this.sound.move();
    if (screen) screen.classList.remove("hidden");
  },
  hideIntro() { const s = document.getElementById("introScreen"); if (s) s.classList.add("hidden"); },
  startFromIntro() {
    this.hideIntro();
    const first = Levels.CAMPAIGN[0];
    if (first) this.loadLevelById(first.id);
    else this.loadLevel(Levels.LEVEL_1, this.currentBiome);
  },
  showFinale() {
    this.sound.finale();
    const screen = document.getElementById("finaleScreen");
    const titleEl = document.getElementById("finaleTitle");
    const textEl = document.getElementById("finaleText");
    if (window.Levels.FINALE) {
      if (titleEl) titleEl.textContent = window.Levels.FINALE.title;
      if (textEl) textEl.textContent = window.Levels.FINALE.text;
    }
    this.hideWin();
    this.hideIntro();
    if (screen) screen.classList.remove("hidden");
  },
  restartFromFinale() {
    this.storage.clear();
    const s = document.getElementById("finaleScreen");
    if (s) s.classList.add("hidden");
    this.currentLevelId = null;
    this.currentGarden = 1;
    this.showIntro();
  }
});

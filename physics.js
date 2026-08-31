// ============================================================
//  Книга Камней — физика/ввод/анимация (physics.js). Дословно из engine.js.
//  Расширяет Game.prototype. После game.js.
// ============================================================
Object.assign(Game.prototype, {
  _canMove(block, dx, dy) {
    const t = Levels.TYPES[block.type];
    if (t.static) return false;
    if (t.locked === 'v' && dx !== 0) return false;
    if (t.locked === 'h' && dy !== 0) return false;
    const nx = block.x + dx, ny = block.y + dy;
    if (nx < 0 || ny < 0 || nx + t.w > this.gridW || ny + t.h > this.gridH) return false;
    if (window.Solver.blockHitsTrap(this.traps, block.type, nx, ny)) return false;
    // коллизия с другими блоками
    for (const o of this.blocks) {
      if (o === block) continue;
      const ot = Levels.TYPES[o.type];
      if (nx < o.x + ot.w && nx + t.w > o.x && ny < o.y + ot.h && ny + t.h > o.y) return false;
    }
    return true;
  },
  _adjacentMagnet(block, dx, dy) {
    const T = window.Levels.TYPES;
    const t = T[block.type];
    if (!t.magnet) return null;
    for (const o of this.blocks) {
      if (o === block || !T[o.type].magnet) continue;
      const ot = T[o.type];
      const overlapY = block.y < o.y + ot.h && block.y + t.h > o.y;
      const overlapX = block.x < o.x + ot.w && block.x + t.w > o.x;
      if (dy !== 0 && overlapX) {
        if (dy < 0 && o.y + ot.h === block.y) return o;
        if (dy > 0 && block.y + t.h === o.y) return o;
      }
      if (dx !== 0 && overlapY) {
        if (dx < 0 && o.x + ot.w === block.x) return o;
        if (dx > 0 && block.x + t.w === o.x) return o;
      }
    }
    return null;
  },
  bindInput() {
    const c = this.canvas;
    const getPos = (e) => {
      const rect = c.getBoundingClientRect();
      const src = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      return { x: src.clientX - rect.left, y: src.clientY - rect.top };
    };
    const onStart = (e) => { if (this.won || this.animating) return; const p = getPos(e); this.dragBlock = this.blockAt(p.x, p.y); this.dragStart = p; };
    const onMove = (e) => { if (this.dragBlock && e.cancelable) e.preventDefault(); };
    const onEnd = (e) => {
      if (this.won || !this.dragBlock) return;
      const p = getPos(e);
      const dxPix = p.x - this.dragStart.x, dyPix = p.y - this.dragStart.y;
      if (Math.hypot(dxPix, dyPix) >= this.SWIPE_THRESHOLD) {
        let dx = 0, dy = 0;
        if (Math.abs(dxPix) > Math.abs(dyPix)) dx = dxPix > 0 ? 1 : -1; else dy = dyPix > 0 ? 1 : -1;
        this.tryMove(this.dragBlock, dx, dy);
      }
      this.dragBlock = null;
    };
    c.addEventListener("mousedown", onStart);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    c.addEventListener("touchstart", onStart, { passive: false });
    c.addEventListener("touchmove", onMove, { passive: false });
    c.addEventListener("touchend", onEnd);
  },
  blockAt(px, py) {
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const b = this.blocks[i], t = Levels.TYPES[b.type];
      const { px: bx, py: by } = this.cellToPx(b.x, b.y);
      const w = t.w * this.cellSize, h = t.h * this.cellSize;
      if (px >= bx && px <= bx + w && py >= by && py <= by + h) return b;
    }
    return null;
  },
  tryMove(block, dx, dy) {
    if (this.won || this.animating) return;
    this._hideMechHint(); // любой свайп/касание блока скрывает подсказку механики (Этап 2.3)
    const t = Levels.TYPES[block.type];
    if (t.static) return; // STATUE — игнор

    // Замок: запрещённая ось -> дёргается 3px и возвращается (120мс)
    if ((t.locked === 'v' && dx !== 0) || (t.locked === 'h' && dy !== 0)) {
      this._jitter(block, dx, dy);
      this.sound.blocked();
      return;
    }

    // Магнит: сначала попытка парой
    if (t.magnet) {
      const partner = this._adjacentMagnet(block, dx, dy);
      if (partner) {
        const onx = partner.x + dx, ony = partner.y + dy;
        const ot = Levels.TYPES[partner.type];
        const pairOK =
          onx >= 0 && ony >= 0 && onx + ot.w <= this.gridW && ony + ot.h <= this.gridH &&
          !window.Solver.blockHitsTrap(this.traps, partner.type, onx, ony) &&
          this._noCollidePair(block, partner, block.x + dx, block.y + dy, onx, ony);
        if (pairOK) {
          const idx = this.blocks.indexOf(block), pidx = this.blocks.indexOf(partner);
          this.history.push({ items: [{ idx, oldX: block.x, oldY: block.y }, { idx: pidx, oldX: partner.x, oldY: partner.y }] });
          this._applyAndAnimate([[block, block.x + dx, block.y + dy], [partner, onx, ony]], true);
          return;
        }
        // пара не может — связь рвётся, одиночный сдвиг
      }
    }

    if (!this._canMove(block, dx, dy)) {
      // лёгкий дёр / звук запрета
      this._jitter(block, dx, dy);
      this.sound.blocked();
      return;
    }
    const idx = this.blocks.indexOf(block);
    this.history.push({ items: [{ idx, oldX: block.x, oldY: block.y }] });
    this._applyAndAnimate([[block, block.x + dx, block.y + dy]], false);
  },
  _noCollidePair(a, b, anx, any, bnx, bny) {
    const T = window.Levels.TYPES;
    const ta = T[a.type], tb = T[b.type];
    for (const o of this.blocks) {
      if (o === a || o === b) continue;
      const ot = T[o.type];
      if (anx < o.x + ot.w && anx + ta.w > o.x && any < o.y + ot.h && any + ta.h > o.y) return false;
      if (bnx < o.x + ot.w && bnx + tb.w > o.x && bny < o.y + ot.h && bny + tb.h > o.y) return false;
    }
    if (anx < bnx + tb.w && anx + ta.w > bnx && any < bny + tb.h && any + ta.h > bny) return false;
    return true;
  },
  _applyAndAnimate(changes, isPair) {
    const now = performance.now();
    // Часть 3: рисуем борозды на trailsCanvas ДО применения новых координат
    const cs = this.cellSize;
    for (const [b, nx, ny] of changes) {
      const t = window.Levels.TYPES[b.type];
      const w = t.w * cs, h = t.h * cs;
      const from = this.cellToPx(b.x, b.y);
      const to = this.cellToPx(nx, ny);
      this._drawTrail(from.px + w / 2, from.py + h / 2, to.px + w / 2, to.py + h / 2, w, h);
    }
    this._animBlocks = changes.map(([b, nx, ny]) => ({ b, fx: b.x, fy: b.y, tx: nx, ty: ny, t0: now }));
    for (const [b, nx, ny] of changes) {
      b.x = nx; b.y = ny;
    }
    // 1.6: следы — 4-6 коротких dust-частиц у trailing-грани блока
    for (const [b, nx, ny] of changes) {
      const t = window.Levels.TYPES[b.type];
      const w = t.w * cs, h = t.h * cs;
      const to = this.cellToPx(nx, ny);
      const tx = to.px + w / 2, ty = to.py + h / 2;
      const count = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.particles.parts.push({
          x: tx + (Math.random() - 0.5) * w * 0.8, y: ty + (Math.random() - 0.5) * h * 0.8,
          vy: 8 + Math.random() * 14, vx: (Math.random() - 0.5) * 16,
          size: 1 + Math.random() * 1.6, phase: Math.random() * 6.28, rot: 0, vr: 0,
          sway: 1, color: 'rgba(210,200,180,0.45)'
        });
      }
    }
    this.moves++;
    this.sound.move();
    this.updateUI();
    this.animating = true;
    this.saveState();
    this._animOnDone = () => { this.animating = false; this._animBlocks = null; this._postMove(); };
  },
  _drawTrail(fx, fy, tx, ty, w, h) {
    const g = this.trailsCtx; if (!g) return;
    const dx = tx - fx, dy = ty - fy;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len, uy = dy / len;       // вдоль движения
    const px = -uy, py = ux;                    // перпендикуляр
    const span = Math.min(w, h) * 0.6 / 2;      // половина ширины группы (~60% клетки)
    g.save();
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, this.cellSize * 0.04);
    // три тёмные линии с шагом
    const offs = [-span * 0.6, 0, span * 0.6];
    for (const o of offs) {
      g.strokeStyle = 'rgba(0,0,0,0.10)';
      g.beginPath();
      g.moveTo(fx + px * o, fy + py * o);
      g.lineTo(tx + px * o, ty + py * o);
      g.stroke();
    }
    // светлая линия со смещением 1px
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.beginPath();
    g.moveTo(fx + py * 1 + px * (span * 0.3), fy - px * 1 + py * (span * 0.3));
    g.lineTo(tx + py * 1 + px * (span * 0.3), ty - px * 1 + py * (span * 0.3));
    g.stroke();
    g.restore();
  },
  clearTrails() {
    if (!this.trailsCtx) return;
    const W = window.innerWidth, H = window.innerHeight;
    this.trailsCtx.clearRect(0, 0, W, H);
  },
  _tickAnim(now) {
    if (!this._animBlocks || !this._animBlocks.length) return;
    let allDone = true;
    for (const a of this._animBlocks) {
      let k = (now - a.t0) / this._animDur;
      if (k >= 1) { a.ease = 1; }
      else { allDone = false; a.ease = 1 - Math.pow(1 - k, 3); } // ease-out cubic
    }
    if (allDone && this._animOnDone) {
      const cb = this._animOnDone; this._animOnDone = null; cb();
    }
  },
  _jitter(block, dx, dy) {
    const ctx = this.ctx; if (!ctx) return;
    const dir = (dx !== 0) ? dx : dy;
    const axis = (dx !== 0) ? 'x' : 'y';
    const start = performance.now();
    const stepJ = (t) => {
      const k = (t - start) / 120;
      if (k >= 1) {
        this._jitterOff = null;
        this.draw();
        return;
      }
      const off = Math.sin(k * Math.PI) * 3 * dir;
      this._jitterOff = { b: block, off, axis };
      this.draw();
      requestAnimationFrame(stepJ);
    };
    requestAnimationFrame(stepJ);
  },
  _postMove() {
    this._hideMechHint();
    this.saveState();
    const main = this.blocks.find(b => b.type === 'MAIN');
    if (main && main.x === Levels.EXIT_X && main.y === Levels.EXIT_Y && !this.won && !this._victoryPlaying) this._beginVictory();
    else this.draw();
  }
});

// Математическое ядро: проверка коллизий и BFS-решатель головоломки Klotski.
window.Solver = {};

// Возвращает true, если есть пересечение блоков (AABB) или выход за границы.
window.Solver.checkCollision = function (blocks, gridW, gridH) {
  for (const b of blocks) {
    const t = window.Levels.TYPES[b.type];
    if (b.x < 0 || b.y < 0 || b.x + t.w > gridW || b.y + t.h > gridH) return true;
  }
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      const ta = window.Levels.TYPES[a.type], tb = window.Levels.TYPES[b.type];
      const overlapX = a.x < b.x + tb.w && a.x + ta.w > b.x;
      const overlapY = a.y < b.y + tb.h && a.y + ta.h > b.y;
      if (overlapX && overlapY) return true;
    }
  }
  return false;
};

// Ловушки: блокирует клетку для блока данного типа.
// kind 'main' -> тип MAIN; kind 'small' -> тип SMALL.
// Возвращает true, если блок типа type НЕ может стоять/вставать на (x,y).
window.Solver.trapBlocks = function (traps, type, x, y) {
  if (!traps || !traps.length) return false;
  for (const tr of traps) {
    if (tr.x !== x || tr.y !== y) continue;
    if (tr.kind === 'main' && type === 'MAIN') return true;
    if (tr.kind === 'small' && type === 'SMALL') return true;
  }
  return false;
};

// Проверка всех клеток блока на ловушки (для новой позиции).
window.Solver.blockHitsTrap = function (traps, type, x, y) {
  const t = window.Levels.TYPES[type];
  for (let dx = 0; dx < t.w; dx++)
    for (let dy = 0; dy < t.h; dy++)
      if (window.Solver.trapBlocks(traps, type, x + dx, y + dy)) return true;
  return false;
};

// ============================================================
//  KlotskiSolver — поиск в ширину (BFS) кратчайшего решения.
// ============================================================
class KlotskiSolver {
  // Ключ состояния (блоки одного типа взаимозаменяемы).
  // ВАЖНО: не менять (используется solver'ом и сравнением сейвов).
  getStateKey(blocks) {
    return blocks.map(b => `${b.type}:${b.x},${b.y}`).sort().join('|');
  }

  // Перебор всех допустимых ходов (сдвиг каждого блока на 1 клетку).
  // Возвращает массив { blocks, items }, где items = [{ i, oldX, oldY, nx, ny }].
  getPossibleMoves(blocks, gridW, gridH, traps = []) {
    const moves = [];
    const dirs = [{ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }];
    const T = window.Levels.TYPES;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const t = T[block.type];
      if (t.static) continue; // STATUE не двигается

      // Ограничение оси для замков
      const allowDX = !t.locked || t.locked === 'h';
      const allowDY = !t.locked || t.locked === 'v';

      for (const d of dirs) {
        const dx = d.dx, dy = d.dy;
        if (dx !== 0 && !allowDX) continue;
        if (dy !== 0 && !allowDY) continue;

        // --- Одиночный сдвиг ---
        const nx = block.x + dx, ny = block.y + dy;
        let singleOK = true;
        if (nx < 0 || ny < 0 || nx + t.w > gridW || ny + t.h > gridH) singleOK = false;
        else if (window.Solver.blockHitsTrap(traps, block.type, nx, ny)) singleOK = false;
        else if (this._collides(blocks, i, nx, ny, t.w, t.h)) singleOK = false;
        if (singleOK) {
          const next = this._clone(blocks);
          next[i] = { type: block.type, x: nx, y: ny };
          moves.push({ blocks: next, items: [{ i, oldX: block.x, oldY: block.y, nx, ny }] });
        }

        // --- Магнит: пара (сдвиг вместе с соседним магнитом по направлению) ---
        if (t.magnet) {
          const j = this._adjacentMagnet(blocks, i, dx, dy);
          if (j >= 0) {
            const ob = blocks[j], ot = T[ob.type];
            const onx = ob.x + dx, ony = ob.y + dy;
            if (onx < 0 || ony < 0 || onx + ot.w > gridW || ony + ot.h > gridH) continue;
            if (window.Solver.blockHitsTrap(traps, ob.type, onx, ony)) continue;
            if (this._collidesPair(blocks, i, j, nx, ny, onx, ony)) continue;
            const nextP = this._clone(blocks);
            nextP[i] = { type: block.type, x: nx, y: ny };
            nextP[j] = { type: ob.type, x: onx, y: ony };
            moves.push({
              blocks: nextP,
              items: [
                { i, oldX: block.x, oldY: block.y, nx, ny },
                { i: j, oldX: ob.x, oldY: ob.y, nx: onx, ny: ony }
              ]
            });
          }
        }
      }
    }
    return moves;
  }

  _collides(blocks, skip, nx, ny, nw, nh) {
    for (let k = 0; k < blocks.length; k++) {
      if (k === skip) continue;
      const o = blocks[k], ot = window.Levels.TYPES[o.type];
      if (nx < o.x + ot.w && nx + nw > o.x && ny < o.y + ot.h && ny + nh > o.y) return true;
    }
    return false;
  }

  _collidesPair(blocks, i, j, nx, ny, onx, ony) {
    const ti = window.Levels.TYPES[blocks[i].type];
    const tj = window.Levels.TYPES[blocks[j].type];
    // Сначала проверяем каждый против всех остальных (кроме пары)
    for (let k = 0; k < blocks.length; k++) {
      if (k === i || k === j) continue;
      const o = blocks[k], ot = window.Levels.TYPES[o.type];
      if (nx < o.x + ot.w && nx + ti.w > o.x && ny < o.y + ot.h && ny + ti.h > o.y) return true;
      if (onx < o.x + ot.w && onx + tj.w > o.x && ony < o.y + ot.h && ony + tj.h > o.y) return true;
    }
    // Пара не должна пересекаться сама с собой (если движутся в одном направлении — не пересекутся)
    if (nx < onx + tj.w && nx + ti.w > onx && ny < ony + tj.h && ny + ti.h > ony) return true;
    return false;
  }

  // Находит индекс смежного магнита у блока i в направлении (dx,dy).
  _adjacentMagnet(blocks, i, dx, dy) {
    const b = blocks[i], t = window.Levels.TYPES[b.type];
    const T = window.Levels.TYPES;
    for (let j = 0; j < blocks.length; j++) {
      if (j === i) continue;
      const o = blocks[j];
      if (!T[o.type].magnet) continue;
      // смежность: граничат сторонами, и сосед — с той стороны, куда движемся
      const overlapY = b.y < o.y + T[o.type].h && b.y + t.h > o.y;
      const overlapX = b.x < o.x + T[o.type].w && b.x + t.w > o.x;
      if (dy !== 0 && overlapX) {
        if (dy < 0 && o.y + T[o.type].h === b.y) return j; // сосед сверху
        if (dy > 0 && b.y + t.h === o.y) return j;          // сосед снизу
      }
      if (dx !== 0 && overlapY) {
        if (dx < 0 && o.x + T[o.type].w === b.x) return j; // сосед слева
        if (dx > 0 && b.x + t.w === o.x) return j;          // сосед справа
      }
    }
    return -1;
  }

  _clone(blocks) { return blocks.map(b => ({ type: b.type, x: b.x, y: b.y })); }

  // BFS-решение. Возвращает { par, solved } или null.
  solve(blocks, gridW, gridH, exitX, exitY, traps = [], maxStates = 200000) {
    const isSolved = (s) => { const m = s.find(b => b.type === 'MAIN'); return m && m.x === exitX && m.y === exitY; };
    if (isSolved(blocks)) return { par: 0, solved: true };

    const visited = new Set([this.getStateKey(blocks)]);
    let queue = [{ state: blocks, depth: 0 }];
    let processed = 0;

    while (queue.length > 0) {
      const { state, depth } = queue.shift();
      processed++;
      if (processed > maxStates) return null;

      for (const mv of this.getPossibleMoves(state, gridW, gridH, traps)) {
        const next = mv.blocks;
        const key = this.getStateKey(next);
        if (visited.has(key)) continue;
        visited.add(key);
        if (isSolved(next)) return { par: depth + 1, solved: true };
        queue.push({ state: next, depth: depth + 1 });
      }
    }
    return null;
  }

  // Первый ход на кратчайшем пути к цели. Возвращает { blockIndex, dx, dy, pairIndex? } или null.
  getHint(blocks, gridW, gridH, exitX, exitY, traps = [], maxStates = 200000) {
    const isSolved = (s) => { const m = s.find(b => b.type === 'MAIN'); return m && m.x === exitX && m.y === exitY; };
    if (isSolved(blocks)) return null;

    const visited = new Set([this.getStateKey(blocks)]);
    const startNode = { state: blocks, parent: null, move: null };
    const queue = [startNode];
    let processed = 0;

    while (queue.length > 0) {
      const node = queue.shift();
      processed++;
      if (processed > maxStates) return null;

      const neighbors = this.getPossibleMoves(node.state, gridW, gridH, traps);
      for (const mv of neighbors) {
        const next = mv.blocks;
        const key = this.getStateKey(next);
        if (visited.has(key)) continue;
        visited.add(key);

        const prev = node.state;
        const item = mv.items[0]; // ведущий блок хода
        const moveInfo = {
          blockIndex: item.i,
          dx: item.nx - prev[item.i].x,
          dy: item.ny - prev[item.i].y,
          pairIndex: mv.items.length > 1 ? mv.items[1].i : undefined
        };
        const childNode = { state: next, parent: node, move: moveInfo };

        if (isSolved(next)) {
          let cur = childNode, firstMove = cur.move;
          while (cur.parent && cur.parent.parent) { cur = cur.parent; firstMove = cur.move; }
          return firstMove || null;
        }
        queue.push(childNode);
      }
    }
    return null;
  }

  // Случайная раскладка (1 MAIN, 4-5 генералов, 4 SMALL, 2 пустые) без коллизий.
  randomLayout(gridW, gridH) {
    const generals = Math.random() < 0.5 ? 4 : 5;
    const plan = ['MAIN'];
    for (let i = 0; i < generals; i++) plan.push(Math.random() < 0.6 ? 'VERT' : 'HORIZ');
    for (let i = 0; i < 4; i++) plan.push('SMALL');

    const cells = [];
    for (let y = 0; y < gridH; y++)
      for (let x = 0; x < gridW; x++) cells.push({ x, y });
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    const used = Array(gridW * gridH).fill(false);
    const blocks = [];
    let ci = 0;
    for (const type of plan) {
      const t = window.Levels.TYPES[type];
      let placed = false;
      while (ci < cells.length) {
        const c = cells[ci++];
        if (c.x + t.w > gridW || c.y + t.h > gridH) continue;
        let free = true;
        for (let dx = 0; dx < t.w && free; dx++)
          for (let dy = 0; dy < t.h && free; dy++)
            if (used[(c.y + dy) * gridW + (c.x + dx)]) free = false;
        if (!free) continue;
        if (type === 'MAIN' && c.x === window.Levels.EXIT_X && c.y === window.Levels.EXIT_Y) continue;
        for (let dx = 0; dx < t.w; dx++)
          for (let dy = 0; dy < t.h; dy++)
            used[(c.y + dy) * gridW + (c.x + dx)] = true;
        blocks.push({ type, x: c.x, y: c.y });
        placed = true;
        break;
      }
      if (!placed) return null;
    }
    return blocks;
  }
}

window.Solver.KlotskiSolver = KlotskiSolver;

// ============================================================
//  ГЕНЕРАЦИЯ уровня с целевым Par.
//  Возвращает { layout, par } или null. rng — функция-генератор [0,1) (по умолчанию Math.random).
// ============================================================
window.Solver.generateLevel = function (targetPar, tolerance = 20, maxAttempts = 200, rng = Math.random) {
  const W = window.Levels.GRID_W, H = window.Levels.GRID_H;
  const solver = new KlotskiSolver();
  for (let a = 0; a < maxAttempts; a++) {
    const blocks = solver.randomLayoutRng(W, H, rng);
    if (!blocks) continue;
    if (window.Solver.checkCollision(blocks, W, H)) continue;
    const r = solver.solve(blocks.map(b => ({ ...b })), W, H, window.Levels.EXIT_X, window.Levels.EXIT_Y);
    if (!r || !r.solved) continue;
    if (Math.abs(r.par - targetPar) <= tolerance) {
      const layout = window.Solver.blocksToLayout(blocks);
      return { layout, par: r.par };
    }
  }
  return null;
};

// randomLayout с внешним rng (для детерминированного Испытания дня)
KlotskiSolver.prototype.randomLayoutRng = function (gridW, gridH, rng) {
  const rnd = () => rng();
  const generals = rnd() < 0.5 ? 4 : 5;
  const plan = ['MAIN'];
  for (let i = 0; i < generals; i++) plan.push(rnd() < 0.6 ? 'VERT' : 'HORIZ');
  for (let i = 0; i < 4; i++) plan.push('SMALL');

  const cells = [];
  for (let y = 0; y < gridH; y++)
    for (let x = 0; x < gridW; x++) cells.push({ x, y });
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const used = Array(gridW * gridH).fill(false);
  const blocks = [];
  let ci = 0;
  for (const type of plan) {
    const t = window.Levels.TYPES[type];
    let placed = false;
    while (ci < cells.length) {
      const c = cells[ci++];
      if (c.x + t.w > gridW || c.y + t.h > gridH) continue;
      let free = true;
      for (let dx = 0; dx < t.w && free; dx++)
        for (let dy = 0; dy < t.h && free; dy++)
          if (used[(c.y + dy) * gridW + (c.x + dx)]) free = false;
      if (!free) continue;
      if (type === 'MAIN' && c.x === window.Levels.EXIT_X && c.y === window.Levels.EXIT_Y) continue;
      for (let dx = 0; dx < t.w; dx++)
        for (let dy = 0; dy < t.h; dy++)
          used[(c.y + dy) * gridW + (c.x + dx)] = true;
      blocks.push({ type, x: c.x, y: c.y });
      placed = true;
      break;
    }
    if (!placed) return null;
  }
  return blocks;
};

// Блоки -> строка 20 символов (с учётом новых типов)
window.Solver.blocksToLayout = function (blocks) {
  const W = window.Levels.GRID_W, H = window.Levels.GRID_H;
  const grid = Array(W * H).fill('0');
  const code = window.Levels.TYPE_CODE;
  for (const b of blocks) {
    const t = window.Levels.TYPES[b.type];
    const ch = code[b.type];
    if (!ch) continue;
    for (let dx = 0; dx < t.w; dx++)
      for (let dy = 0; dy < t.h; dy++)
        grid[(b.y + dy) * W + (b.x + dx)] = ch;
  }
  return grid.join('');
};

// Строка 20 символов -> массив блоков
window.Solver.layoutToBlocks = function (layoutStr) {
  return window.Levels.parseLayout(layoutStr);
};

window.Solver.test = function () {
  console.log("[Solver] Математическое ядро готово");
};

window.Solver.test();

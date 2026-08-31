// База данных уровней игры "Книга Камней"
window.Levels = {};

// Типы блоков: размеры в клетках (ширина x высота)
window.Levels.TYPES = {
  MAIN:  { w: 2, h: 2 }, // Священный камень (главный)
  VERT:  { w: 1, h: 2 }, // Вертикальный камень
  HORIZ: { w: 2, h: 1 }, // Горизонтальный камень
  SMALL: { w: 1, h: 1 }, // Малый камень
  VLOCK: { w: 1, h: 2, locked: 'v' }, // Вертикальный замок: ходит ТОЛЬКО вверх/вниз
  HLOCK: { w: 2, h: 1, locked: 'h' }, // Горизонтальный замок: ходит ТОЛЬКО влево/вправо
  STATUE:{ w: 1, h: 1, static: true }, // Статуя: не двигается никогда
  MAGNET:{ w: 1, h: 1, magnet: true }  // Магнит: склеивается с соседним магнитом
};

// Настройки игрового поля
window.Levels.GRID_W = 4;
window.Levels.GRID_H = 5;
window.Levels.EXIT_X = 1; // Колонка выхода (целевая x для MAIN)
window.Levels.EXIT_Y = 3; // Строка выхода (целевая y для MAIN)

// Цифры раскладки -> тип блока
window.Levels.LAYOUT_CODE = {
  '0': null, '1': 'SMALL', '2': 'VERT', '3': 'HORIZ', '4': 'MAIN',
  '5': 'VLOCK', '6': 'HLOCK', '7': 'STATUE', '8': 'MAGNET'
};

// Числовой код для обратного преобразования блоков -> layout (Solver.blocksToLayout)
window.Levels.TYPE_CODE = (function () {
  const code = {};
  for (const k in window.Levels.LAYOUT_CODE) {
    const t = window.Levels.LAYOUT_CODE[k];
    if (t) code[t] = k;
  }
  return code;
})();

// ------------------------------------------------------------
//  БИОМЫ (7 штук) — визуальные темы
// ------------------------------------------------------------
window.Levels.BIOMES = {
  KYOTO:   { nameRu: 'Рассвет', sand: ['#f4ebd8', '#e3d5b8'], accent: '#d4c9b0', atmo: { particles: { kind: 'dust',    count: 6,  colors: ['rgba(212,201,176,0.35)'] }, decor: 'bamboo' } },
  MOSS:    { nameRu: 'Мох',     sand: ['#d4e8c4', '#b8d4a8'], accent: '#a8c494', atmo: { particles: { kind: 'spores',  count: 9,  colors: ['rgba(140,190,120,0.40)'] }, decor: 'mossstones' } },
  SAKURA:  { nameRu: 'Весна',  sand: ['#f4d8e8', '#e8c4d8'], accent: '#e0a8c4', atmo: { particles: { kind: 'petals',  count: 14, colors: ['#f6c9dd', '#f2b3cf', '#ee9dbf'] }, decor: 'branch' } },
  AUTUMN:  { nameRu: 'Осень',   sand: ['#e8c4a4', '#d4a884'], accent: '#c49470', atmo: { particles: { kind: 'leaves',  count: 11, colors: ['#d4793a', '#c05f2e', '#e09040'] }, decor: 'maple' } },
  WINTER:  { nameRu: 'Зима',    sand: ['#d8d8e8', '#c4c4d4'], accent: '#b0b0c4', atmo: { particles: { kind: 'snow',    count: 20, colors: ['rgba(255,255,255,0.80)'] }, decor: 'drifts' } },
  DESERT:  { nameRu: 'Пустыня', sand: ['#f0d8a0', '#e0c480'], accent: '#d0b060', atmo: { particles: { kind: 'sand',    count: 10, colors: ['rgba(208,176,96,0.40)'] }, decor: 'dunes' } },
  GLACIER: { nameRu: 'Лёд',     sand: ['#c8e0f0', '#a8c8e0'], accent: '#90b0d0', atmo: { particles: { kind: 'sparkle', count: 7,  colors: ['rgba(255,255,255,0.90)'] }, decor: 'cracks' } }
};

// ------------------------------------------------------------
//  parseLayout — строка 20 символов (4x5) -> массив блоков.
//  Чтение слева-направо, сверху-вниз. Занятые клетки помечаем.
// ------------------------------------------------------------
window.Levels.parseLayout = function (str) {
  if (!str || str.length !== 20) {
    console.error("[Levels] Неверная длина layout: ожидается 20 символов, получено " + (str ? str.length : 'null'));
    return [];
  }
  const W = window.Levels.GRID_W, H = window.Levels.GRID_H;
  const visited = Array(W * H).fill(false);
  const blocks = [];
  for (let idx = 0; idx < 20; idx++) {
    const ch = str[idx];
    const type = window.Levels.LAYOUT_CODE[ch];
    if (!type) continue;            // 0 — пусто
    if (visited[idx]) continue;     // уже часть другого блока
    const x = idx % W;
    const y = Math.floor(idx / W);
    const t = window.Levels.TYPES[type];
    for (let dx = 0; dx < t.w; dx++)
      for (let dy = 0; dy < t.h; dy++)
        visited[(y + dy) * W + (x + dx)] = true;
    blocks.push({ type, x, y });
  }
  return blocks;
};

// ------------------------------------------------------------
//  КАМПАНИЯ (Этап 2.1) — 7 глав, ЯВНЫЙ порядок (массив, без автосортировки).
//  Внутри главы — по par по возрастанию, но порядок зафиксирован в данных.
//  Все layout-строки и par сохранены из предыдущей версии (BFS-проверены).
//  biome = биом главы. id перенумерованы последовательно 1..49.
// ------------------------------------------------------------
window.Levels.CAMPAIGN = [
  // ===== ГЛАВА 1 — Рассвет (KYOTO), обучение, 6 классик =====
  { id: 1,  nameRu: 'Порог',         garden: 1, biome: 'KYOTO',   layout: '00000000044004400110', par: 3 },
  { id: 2,  nameRu: 'Ступень',        garden: 1, biome: 'KYOTO',   layout: '00000000044004401331', par: 9 },
  { id: 3,  nameRu: 'Перестановка',   garden: 1, biome: 'KYOTO',   layout: '44104410001100010330', par: 10 },
  { id: 4,  nameRu: 'Первый замок',   garden: 1, biome: 'KYOTO',   layout: '00104402442201200330', par: 12 },
  { id: 5,  nameRu: 'Обход',          garden: 1, biome: 'KYOTO',   layout: '04400440100103300110', par: 13 },
  { id: 6,  nameRu: 'Порог дальний',  garden: 1, biome: 'KYOTO',   layout: '01001044224422121332', par: 29 },

  // ===== ГЛАВА 2 — Мох (MOSS), механика = замки =====
  { id: 7,  nameRu: 'Введение: Замки', garden: 2, biome: 'MOSS', layout: '33204421441052215220', par: 21 },
  { id: 8,  nameRu: 'Пропасть',       garden: 2, biome: 'MOSS',   layout: '22112221212020443344', par: 41 },
  { id: 9,  nameRu: 'Туман',          garden: 2, biome: 'MOSS',   layout: '24422000313211120001', par: 69 },
  { id: 10, nameRu: 'Вертикаль',      garden: 2, biome: 'MOSS',   layout: '44114451215021013333', par: 75 },
  { id: 11, nameRu: 'Папороть',      garden: 2, biome: 'MOSS',   layout: '03321442144033121332', par: 80 },
  { id: 12, nameRu: 'Ручей',          garden: 2, biome: 'MOSS',   layout: '23312144114433020332', par: 88 },
  { id: 13, nameRu: 'Горизонт',       garden: 2, biome: 'MOSS',   layout: '44104411152115201331', par: 95 },
  { id: 14, nameRu: 'Камни',          garden: 2, biome: 'MOSS',   layout: '20112244124423322102', par: 96 },
  { id: 15, nameRu: 'Мшистый след',   garden: 2, biome: 'MOSS',   layout: '20332211224421440331', par: 97 },

  // ===== ГЛАВА 3 — Весна (SAKURA), механика = статуи =====
  { id: 16, nameRu: 'Введение: Статуи', garden: 3, biome: 'SAKURA', layout: '33334433447010201021', par: 18 },
  { id: 17, nameRu: 'Кольцо',          garden: 3, biome: 'SAKURA', layout: '33442144211012330233', par: 50 },
  { id: 18, nameRu: 'Идол',           garden: 3, biome: 'SAKURA', layout: '44114412201222027212', par: 70, traps: [{ x: 1, y: 2, kind: 'main' }] },
  { id: 19, nameRu: 'Немой страж',     garden: 3, biome: 'SAKURA', layout: '44214421033113307330', par: 70, traps: [{ x: 3, y: 4, kind: 'small' }, { x: 0, y: 2, kind: 'main' }] },
  { id: 20, nameRu: 'Лепесток',       garden: 3, biome: 'SAKURA', layout: '10124422442021332133', par: 97 },
  { id: 21, nameRu: 'Ветер',          garden: 3, biome: 'SAKURA', layout: '44334401332012221212', par: 104 },
  { id: 22, nameRu: 'Цветение',       garden: 3, biome: 'SAKURA', layout: '02442244201123322112', par: 107 },
  { id: 23, nameRu: 'Дзен',           garden: 3, biome: 'SAKURA', layout: '44204422112233210331', par: 112 },
  { id: 24, nameRu: 'Классика',       garden: 3, biome: 'SAKURA', layout: '24422442233221121001', par: 116 },

  // ===== ГЛАВА 4 — Осень (AUTUMN), механика = магниты =====
  { id: 25, nameRu: 'Введение: Магниты', garden: 4, biome: 'AUTUMN', layout: '08211220024421442330', par: 15 },
  { id: 26, nameRu: 'Полюс',          garden: 4, biome: 'AUTUMN', layout: '44334401111133011118', par: 35 },
  { id: 27, nameRu: 'Притяжение',      garden: 4, biome: 'AUTUMN', layout: '44114433112011220182', par: 36 },
  { id: 28, nameRu: 'Листопад',        garden: 4, biome: 'AUTUMN', layout: '14400441338833123312', par: 62 },
  { id: 29, nameRu: 'Закат',          garden: 4, biome: 'AUTUMN', layout: '33113344104401223322', par: 116 },
  { id: 30, nameRu: 'Урожай',         garden: 4, biome: 'AUTUMN', layout: '12221222441044103333', par: 120 },
  { id: 31, nameRu: 'Золото',         garden: 4, biome: 'AUTUMN', layout: '21442144333333121002', par: 123 },
  { id: 32, nameRu: 'Багрянец',       garden: 4, biome: 'AUTUMN', layout: '00112331224422442331', par: 126 },

  // ===== ГЛАВА 5 — Зима (WINTER), механика = ловушки =====
  { id: 33, nameRu: 'Введение: Ловушки', garden: 5, biome: 'WINTER', layout: '04412441221122202020', par: 18, traps: [{ x: 3, y: 4, kind: 'main' }] },
  { id: 34, nameRu: 'Мороз',          garden: 5, biome: 'WINTER', layout: '22112202244224413301', par: 50 },
  { id: 35, nameRu: 'Тень лепестка',  garden: 5, biome: 'WINTER', layout: '44024412011113313311', par: 74, traps: [{ x: 3, y: 0, kind: 'main' }, { x: 0, y: 2, kind: 'main' }] },
  { id: 36, nameRu: 'Камень запрета',  garden: 5, biome: 'WINTER', layout: '44114401330111123312', par: 82, traps: [{ x: 2, y: 2, kind: 'main' }, { x: 2, y: 1, kind: 'small' }] },
  { id: 37, nameRu: 'Иней',           garden: 5, biome: 'WINTER', layout: '24402442133211330331', par: 128 },
  { id: 38, nameRu: 'Метель',         garden: 5, biome: 'WINTER', layout: '12442244233002331211', par: 130 },
  { id: 39, nameRu: 'Сугроб',         garden: 5, biome: 'WINTER', layout: '24422442033133103311', par: 131 },
  { id: 40, nameRu: 'Гололёд',        garden: 5, biome: 'WINTER', layout: '04421442233120331331', par: 136 },
  { id: 41, nameRu: 'Вьюга',          garden: 5, biome: 'WINTER', layout: '11442044223322112033', par: 137 },

  // ===== ГЛАВА 6 — Пустыня (DESERT), комбинации =====
  { id: 42, nameRu: 'Хаос',           garden: 6, biome: 'DESERT', layout: '44334471111811180001', par: 45, traps: [{ x: 0, y: 4, kind: 'small' }, { x: 1, y: 4, kind: 'small' }] },
  { id: 43, nameRu: 'Зыбь',           garden: 6, biome: 'DESERT', layout: '24402442331221332011', par: 113 },
  { id: 44, nameRu: 'Мираж дальний',  garden: 6, biome: 'DESERT', layout: '24412441123322332010', par: 126 },
  { id: 45, nameRu: 'Дюны',           garden: 6, biome: 'DESERT', layout: '44124412333300221122', par: 141 },
  { id: 46, nameRu: 'Мираж',          garden: 6, biome: 'DESERT', layout: '14421442133210223320', par: 145 },
  { id: 47, nameRu: 'Оазис',          garden: 6, biome: 'DESERT', layout: '44024412133211223320', par: 145 },

  // ===== ГЛАВА 7 — Лёд (GLACIER), мастерство =====
  { id: 48, nameRu: 'Стихия',         garden: 7, biome: 'GLACIER', layout: '44874452105211101133', par: 107, traps: [{ x: 3, y: 2, kind: 'small' }, { x: 3, y: 3, kind: 'small' }] },
  { id: 49, nameRu: 'Грань',          garden: 7, biome: 'GLACIER', layout: '14421442332211223300', par: 141 },
  { id: 50, nameRu: 'Трещина',        garden: 7, biome: 'GLACIER', layout: '10024412442133221332', par: 151 },
  { id: 51, nameRu: 'Айсберг',        garden: 7, biome: 'GLACIER', layout: '44104411213323320332', par: 155 },
  { id: 52, nameRu: 'Вечная стужа',   garden: 7, biome: 'GLACIER', layout: '21112044024422332331', par: 174 }
];

// Общее количество уровней (для TITLES и проверок)
window.Levels.TOTAL_LEVELS = 52;

window.Levels.getLevel = function (id) {
  return window.Levels.CAMPAIGN.find(l => l.id === id) || null;
};
window.Levels.getGarden = function (n) {
  return window.Levels.CAMPAIGN.filter(l => l.garden === n);
};
window.Levels.getTotal = function () {
  return window.Levels.CAMPAIGN.length;
};

// Для обратной совместимости (базовый уровень)
window.Levels.LEVEL_1 = window.Levels.parseLayout('24422442233221121001');

// ------------------------------------------------------------
//  ЭКСКУР — историческое вступление (экран интро)
// ------------------------------------------------------------
window.Levels.INTRO = {
  title: 'Книга Камней',
  text: 'Начни с первого камня.'
};

// Эпиграфы глав — короткие строки, показываются при переходе между главами
window.Levels.CHAPTER_LINES = {
  1: 'Сад просыпается со светом.',
  2: 'Камень спит во мху.',
  3: 'Лепесток ложится на песок.',
  4: 'Лист укрывает тропу.',
  5: 'Иней сковывает тишину.',
  6: 'Ветер стирает следы.',
  7: 'Лёд помнит воду.'
};

// Идентичность страницы дня — словари для генерации имени
window.Levels.DAILY_ADJ = ['Тихий','Дальний','Мшистый','Зеркальный','Старый','Светлый','Глубокий','Пепельный'];
window.Levels.DAILY_NOUN = ['пруд','порог','след','лист','камень','ветер','мост','огонь'];

// ------------------------------------------------------------
//  ФИНАЛ — финальный экран после последнего уровня
// ------------------------------------------------------------
window.Levels.FINALE = {
  title: 'Книга закрыта',
  text: 'Ты провёл большой камень через все семь глав. Книга закрыта.\n\nНо в книге есть страницы без номеров — Сансара. Возвращайся.'
};

// ------------------------------------------------------------
//  ТИТУЛЫ (Часть 5) — условия получения
// ------------------------------------------------------------
window.Levels.TITLES = [
  { id: 'uch', name: 'Ученик',   cond: '1 уровень' },
  { id: 'mon', name: 'Монах',    cond: '10 уровней' },
  { id: 'mas', name: 'Мастер',   cond: '5 идеальных' },
  { id: 'sen', name: 'Сенсей',   cond: 'все 52' },
  { id: 'pat', name: 'Патриарх', cond: '10 идеальных подряд' }
];

// ------------------------------------------------------------
//  НАСТРОЙКИ МАСТЕРСКОЙ (Часть 5) — скины песка и узоры MAIN
// ------------------------------------------------------------
window.Levels.SKINS = [
  { id: 'classic', name: 'Классика', price: 0,  sand: ['#f4ebd8', '#e3d5b8'], accent: '#d4c9b0' },
  { id: 'volcano', name: 'Вулкан',   price: 10, sand: ['#3a3a3a', '#2a2a2a'], accent: '#5a4a4a' },
  { id: 'neon',    name: 'Неон',     price: 20, sand: ['#1a1a2e', '#16213e'], accent: '#0ff0ff' },
  { id: 'gold',    name: 'Золото',   price: 30, sand: ['#e8c877', '#c9a85a'], accent: '#caa84a' }
];
window.Levels.PATTERNS = ['none', 'spiral', 'diamond', 'rune'];

const total = window.Levels.getTotal();
const gardens = [...new Set(window.Levels.CAMPAIGN.map(l => l.garden))].sort((a, b) => a - b);
console.log(`[Levels] Загружено ${total} уровней, Главы: ${gardens.join('-')}`)

(() => {
  const SAVE_KEY = 'number-miner-clicker-v2';
  const PAGE = document.body.dataset.page || 'mine';

  /* ================= Chapter 1 ================= */
  const upgrades = [
    { id:'pickaxe', name:'Улучшенная кирка', desc:'+1 руда за клик', icon:'⚒', base:25, growth:1.55, click:1 },
    { id:'miner', name:'Шахтёр', desc:'+1 руда в секунду', icon:'♟', base:75, growth:1.65, cps:1 },
    { id:'drill', name:'Буровая установка', desc:'+5 руды в секунду', icon:'▥', base:350, growth:1.72, cps:5 },
    { id:'excavator', name:'Экскаватор', desc:'+20 руды в секунду', icon:'▰', base:1500, growth:1.8, cps:20 }
  ];
  const oreTiers = [
    { name: 'Камень',   color: '#777777', description: 'Обычная порода' },
    { name: 'Уголь',    color: '#292929', description: 'Тёмный и хрупкий' },
    { name: 'Медь',     color: '#a8663d', description: 'Первый ценный металл' },
    { name: 'Железо',   color: '#777d83', description: 'Прочная руда' },
    { name: 'Олово',    color: '#aeb5b7', description: 'Светлый металл' },
    { name: 'Серебро',  color: '#c5cbd0', description: 'Благородный металл' },
    { name: 'Золото',   color: '#b28a35', description: 'Редкая драгоценная руда' },
    { name: 'Никель',   color: '#8d9993', description: 'Прочный сплав' },
    { name: 'Кобальт',  color: '#526d91', description: 'Глубокая синяя жила' },
    { name: 'Титан',    color: '#8c929a', description: 'Лёгкий и прочный' },
    { name: 'Палладий', color: '#b4aaa0', description: 'Редкий металл' },
    { name: 'Изумруд',  color: '#3f8066', description: 'Зелёный кристалл' },
    { name: 'Рубин',    color: '#9b454b', description: 'Красный кристалл' },
    { name: 'Алмаз',    color: '#9bb9c2', description: 'Самоцвет высшей пробы' },
    { name: 'Платина',  color: '#d0d0ce', description: 'Самая глубокая и ценная руда' }
  ];
  const TIER_REQUIREMENTS = (() => {
    const arr = [10000, 10000, 10000];
    const rest = 12, start = 15000, end = 1000000;
    const ratio = Math.pow(end / start, 1 / (rest - 1));
    for (let i = 0; i < rest - 1; i++) arr.push(Math.round(start * Math.pow(ratio, i)));
    arr.push(end);
    return arr;
  })();
  const MAX_TIER_INDEX = oreTiers.length - 1;
  const CHAPTER2_UNLOCK_TIER = 4;

  /* ================= Chapter 2 ================= */
  const GRID_COLS = 14;
  const GRID_ROWS = 10;
  const GRID_SIZE = GRID_COLS * GRID_ROWS;

  const ICONS = {
    gen_steam: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="14" width="20" height="14" rx="2" fill="#3b7d3b"/><rect x="9" y="8" width="14" height="8" rx="2" fill="#2f5f2f"/><circle cx="12" cy="20" r="2" fill="#fff"/><circle cx="20" cy="20" r="2" fill="#fff"/><path d="M12 5c0 1 1 1 1 2s-1 1-1 2M16 4c0 1 1 1 1 2s-1 1-1 2M20 5c0 1 1 1 1 2s-1 1-1 2" stroke="#3b7d3b" stroke-width="1.2" stroke-linecap="round"/></svg>`,
    gen_diesel: `<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="12" width="24" height="16" rx="2" fill="#3a6b4a"/><rect x="8" y="6" width="16" height="8" rx="2" fill="#2b4d36"/><path d="M11 6V3h10v3" stroke="#2b4d36" stroke-width="2"/><circle cx="10" cy="22" r="2.2" fill="#fff"/><circle cx="22" cy="22" r="2.2" fill="#fff"/><path d="M15 16h2v6h-2z" fill="#a9d0b4"/></svg>`,
    gen_turbine: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11" fill="#3d6f8d"/><circle cx="16" cy="16" r="4" fill="#e7f0f5"/><path d="M16 5v8M27 16h-8M16 27v-8M5 16h8" stroke="#e7f0f5" stroke-width="2" stroke-linecap="round"/></svg>`,
    gen_wind: `<svg viewBox="0 0 32 32" fill="none"><rect x="15" y="14" width="2" height="14" fill="#445"/><circle cx="16" cy="12" r="3" fill="#3d6f8d"/><path d="M16 9V3M19 12l5-3M16 15v6M13 12l-5-3" stroke="#3d6f8d" stroke-width="2" stroke-linecap="round"/></svg>`,
    gen_solar: `<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="10" width="26" height="14" rx="1" fill="#2a4d7a"/><path d="M8 10v14M14 10v14M20 10v14M26 10v14M3 15h26M3 20h26" stroke="#a9c7ea" stroke-width="1"/></svg>`,
    gen_nuclear: `<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11" fill="#3d3d55"/><circle cx="16" cy="16" r="4" fill="#e7f0a0"/><path d="M16 5l3 8h-6zM8 24l7-4-3 7zM24 24l-7-4 3 7z" fill="#e7f0a0"/></svg>`,

    tr_small: `<svg viewBox="0 0 32 32" fill="none"><rect x="7" y="7" width="18" height="18" rx="2" fill="#6a4fa3"/><path d="M12 7v18M20 7v18" stroke="#e7e0ff" stroke-width="1.2"/><circle cx="16" cy="16" r="3" fill="#e7e0ff"/></svg>`,
    tr_big: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="5" width="22" height="22" rx="3" fill="#7a5fb5"/><path d="M10 5v22M16 5v22M22 5v22" stroke="#efe9ff" stroke-width="1.2"/><circle cx="16" cy="16" r="4" fill="#efe9ff"/></svg>`,
    tr_sub: `<svg viewBox="0 0 32 32" fill="none"><path d="M6 26h20V12l-4-4H10L6 12z" fill="#553b9e"/><path d="M12 8v6M20 8v6" stroke="#e7e0ff" stroke-width="2"/><circle cx="16" cy="20" r="3" fill="#e7e0ff"/></svg>`,

    fac_basic: `<svg viewBox="0 0 32 32" fill="none"><path d="M4 26V14l6-3v6l6-3v6l6-3v6z" fill="#c08a3a"/><rect x="22" y="10" width="4" height="16" fill="#9e6b1d"/><rect x="8" y="22" width="3" height="3" fill="#fff3d6"/><rect x="14" y="22" width="3" height="3" fill="#fff3d6"/></svg>`,
    fac_smelter: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="12" width="22" height="14" rx="2" fill="#b85a2a"/><path d="M10 26v3M22 26v3" stroke="#7a3a1a" stroke-width="2"/><circle cx="16" cy="19" r="4" fill="#ffcf6b"/><path d="M13 8l2 4M19 8l-2 4" stroke="#ffcf6b" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    fac_assembly: `<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="8" width="24" height="16" rx="2" fill="#9e6b1d"/><path d="M4 14h24" stroke="#fff3d6" stroke-width="1.5"/><circle cx="9" cy="19" r="1.6" fill="#fff3d6"/><circle cx="14" cy="19" r="1.6" fill="#fff3d6"/><circle cx="19" cy="19" r="1.6" fill="#fff3d6"/><circle cx="24" cy="19" r="1.6" fill="#fff3d6"/></svg>`,
    fac_refinery: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="6" width="8" height="20" rx="1.5" fill="#c08a3a"/><rect x="18" y="10" width="8" height="16" rx="1.5" fill="#9e6b1d"/><path d="M8 6V3M22 10V7" stroke="#7a4a10" stroke-width="2" stroke-linecap="round"/><path d="M10 15h4M10 19h4M22 16h4M22 20h4" stroke="#fff3d6" stroke-width="1"/></svg>`,
    fac_chem: `<svg viewBox="0 0 32 32" fill="none"><path d="M10 6h12v6l-2 2v6a4 4 0 0 1-8 0v-6l-2-2z" fill="#7a5fb5"/><path d="M12 20c1.5 1.5 6.5 1.5 8 0" stroke="#efe9ff" stroke-width="1.5" fill="none"/><circle cx="16" cy="9" r="1.2" fill="#efe9ff"/></svg>`,
    fac_textile: `<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="8" width="22" height="16" rx="2" fill="#3a7d8d"/><path d="M8 8v16M12 8v16M16 8v16M20 8v16M24 8v16" stroke="#e7f5f8" stroke-width="1"/><path d="M5 16h22" stroke="#e7f5f8" stroke-width="1.5"/></svg>`,
    fac_food: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="8" width="20" height="16" rx="2" fill="#3b7d3b"/><path d="M6 14h20" stroke="#e7f5e7" stroke-width="1.5"/><circle cx="12" cy="19" r="2" fill="#ffcf6b"/><circle cx="20" cy="19" r="2" fill="#ffcf6b"/></svg>`,
    fac_steel: `<svg viewBox="0 0 32 32" fill="none"><path d="M4 26V12l6 3 6-3 6 3 6-3v11z" fill="#5a6470"/><path d="M4 20h24" stroke="#cfd6df" stroke-width="1.5"/><rect x="14" y="6" width="4" height="6" fill="#9e2b1d"/></svg>`,
    fac_weapons: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="12" width="20" height="14" rx="2" fill="#3d3d55"/><path d="M10 12V8l6-3 6 3v4" fill="#2b2b3d"/><circle cx="16" cy="19" r="3" fill="#e7f0a0"/><path d="M16 16v6M13 19h6" stroke="#3d3d55" stroke-width="1"/></svg>`,
    fac_electronics: `<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="6" width="20" height="20" rx="2" fill="#3a6b4a"/><rect x="10" y="10" width="12" height="12" rx="1" fill="#a9d0b4"/><path d="M16 6v-3M16 29v-3M6 16H3M29 16h-3" stroke="#3a6b4a" stroke-width="1.6"/></svg>`,
    fac_auto: `<svg viewBox="0 0 32 32" fill="none"><path d="M4 22l3-6h18l3 6v4H4z" fill="#2a4d7a"/><circle cx="10" cy="26" r="2.2" fill="#a9c7ea"/><circle cx="22" cy="26" r="2.2" fill="#a9c7ea"/><path d="M10 16l2-4h8l2 4" fill="#a9c7ea"/></svg>`,
    fac_aircraft: `<svg viewBox="0 0 32 32" fill="none"><path d="M3 18l12-4 4-8 3 1-2 7 9 3-1 3-9-1-3 8-3-1 1-7-10 2z" fill="#5a6470"/></svg>`,
    fac_oil: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 4l6 10v10a6 6 0 0 1-12 0V14z" fill="#3d3d55"/><path d="M12 22c1.5 1.5 6.5 1.5 8 0" stroke="#e7e7f0" stroke-width="1.5" fill="none"/></svg>`,
    fac_gem: `<svg viewBox="0 0 32 32" fill="none"><path d="M8 10h16l4 6-12 12L4 16z" fill="#9bb9c2"/><path d="M8 10l8 6 8-6M4 16h24M16 16v12" stroke="#e7f0f5" stroke-width="1"/></svg>`,
    fac_space: `<svg viewBox="0 0 32 32" fill="none"><path d="M16 3c4 4 6 10 6 16l-3 6-3 3-3-3-3-6c0-6 2-12 6-16z" fill="#5a6470"/><circle cx="16" cy="13" r="2.5" fill="#a9c7ea"/><path d="M10 22l-4 6M22 22l4 6" stroke="#9e2b1d" stroke-width="2" stroke-linecap="round"/></svg>`,

    road: `<svg viewBox="0 0 32 32" fill="none"><rect x="0" y="0" width="32" height="32" fill="#3a3a3a"/><path d="M4 16h24" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/></svg>`,
    car: `<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="16" width="26" height="8" rx="2" fill="#e7a53a"/><path d="M8 16l3-5h10l3 5" fill="#f0c070"/><circle cx="9" cy="25" r="2.5" fill="#2b2b2b"/><circle cx="23" cy="25" r="2.5" fill="#2b2b2b"/><rect x="22" y="17" width="5" height="3" fill="#fff3d6"/></svg>`
  };

  const GENERATORS = [
    { id:'gen_steam',   label:'Паровой генератор',   cost:20000,   gen:5,   icon:ICONS.gen_steam,   kind:'generator' },
    { id:'gen_diesel',  label:'Дизельный генератор', cost:45000,   gen:12,  icon:ICONS.gen_diesel,  kind:'generator' },
    { id:'gen_turbine', label:'Турбина',             cost:100000,  gen:30,  icon:ICONS.gen_turbine, kind:'generator' },
    { id:'gen_wind',    label:'Ветряк',              cost:200000,  gen:60,  icon:ICONS.gen_wind,    kind:'generator' },
    { id:'gen_solar',   label:'Солнечная панель',    cost:400000,  gen:120, icon:ICONS.gen_solar,   kind:'generator' },
    { id:'gen_nuclear', label:'Ядерный реактор',     cost:800000,  gen:300, icon:ICONS.gen_nuclear, kind:'generator' }
  ];
  const TRANSFORMERS = [
    { id:'tr_small', label:'Малый трансформатор',   cost:50000,  capacity:25,  icon:ICONS.tr_small, kind:'transformer' },
    { id:'tr_big',   label:'Большой трансформатор', cost:200000, capacity:80,  icon:ICONS.tr_big,   kind:'transformer' },
    { id:'tr_sub',   label:'Подстанция',            cost:700000, capacity:250, icon:ICONS.tr_sub,   kind:'transformer' }
  ];
  const FACTORIES = [
    { id:'fac_basic',       label:'Цех',                   cost:100000,     ore:100,     use:10,     icon:ICONS.fac_basic,       kind:'factory' },
    { id:'fac_smelter',     label:'Плавильня',             cost:250000,     ore:250,     use:20,     icon:ICONS.fac_smelter,     kind:'factory' },
    { id:'fac_assembly',    label:'Сборочный цех',         cost:600000,     ore:625,     use:45,     icon:ICONS.fac_assembly,    kind:'factory' },
    { id:'fac_refinery',    label:'Нефтепереработка',      cost:1500000,    ore:1600,    use:100,    icon:ICONS.fac_refinery,    kind:'factory' },
    { id:'fac_chem',        label:'Химзавод',              cost:3500000,    ore:4000,    use:220,    icon:ICONS.fac_chem,        kind:'factory' },
    { id:'fac_textile',     label:'Текстильная фабрика',   cost:8000000,    ore:10000,   use:480,    icon:ICONS.fac_textile,     kind:'factory' },
    { id:'fac_food',        label:'Пищевой комбинат',      cost:18000000,   ore:25000,   use:1000,   icon:ICONS.fac_food,        kind:'factory' },
    { id:'fac_steel',       label:'Металлургический завод',cost:40000000,   ore:60000,   use:2200,   icon:ICONS.fac_steel,       kind:'factory' },
    { id:'fac_weapons',     label:'Оружейный завод',       cost:90000000,   ore:150000,  use:4800,   icon:ICONS.fac_weapons,     kind:'factory' },
    { id:'fac_electronics', label:'Электроника',           cost:200000000,  ore:375000,  use:10000,  icon:ICONS.fac_electronics, kind:'factory' },
    { id:'fac_auto',        label:'Автозавод',             cost:450000000,  ore:950000,  use:22000,  icon:ICONS.fac_auto,        kind:'factory' },
    { id:'fac_aircraft',    label:'Авиазавод',             cost:1000000000, ore:2400000, use:48000,  icon:ICONS.fac_aircraft,    kind:'factory' },
    { id:'fac_oil',         label:'Нефтевышка',            cost:2200000000, ore:6000000, use:100000, icon:ICONS.fac_oil,         kind:'factory' },
    { id:'fac_gem',         label:'Ювелирный завод',       cost:5000000000, ore:15000000,use:220000, icon:ICONS.fac_gem,         kind:'factory' },
    { id:'fac_space',       label:'Космический завод',     cost:11000000000,ore:37500000,use:480000, icon:ICONS.fac_space,       kind:'factory' }
  ];
  const ROAD_DEF = { id:'road', label:'Дорога',   cost:5000,  icon:ICONS.road, kind:'road' };
  const CAR_DEF  = { id:'car',  label:'Грузовик', cost:30000, icon:ICONS.car,  kind:'car'  };
  const WIRE_COST = 10000;

  const ALL_MECH = {};
  for (const g of GENERATORS)   ALL_MECH[g.id] = g;
  for (const t of TRANSFORMERS) ALL_MECH[t.id] = t;
  for (const f of FACTORIES)    ALL_MECH[f.id] = f;
  ALL_MECH.road = ROAD_DEF;
  ALL_MECH.car  = CAR_DEF;

  /* ================= State ================= */
  const initial = {
    ore:0, total:0, depth:1, minedClicks:0,
    tierIndex:0, tierEarned:0,
    levels:{pickaxe:0,miner:0,drill:0,excavator:0},
    last:Date.now(),
    energy:0, energyCap:1000000,
    cells:{}, links:{}, cars:{},
    indMinerLevel:0, overloadTimer:0,
    log:[],
    chapter2Seen:false,
    inv:{},
    giftsClaimed:{}
  };

  let state = load();
  let combo = 1, lastClick = 0;
  let selectedTool = null;
  let pendingLinkFrom = null;
  let mechFilter = 'all';

  const $ = id => document.getElementById(id);
  const fmt = n => {
    if (n >= 1e12) return (n/1e12).toFixed(2) + 'T';
    if (n >= 1e9)  return (n/1e9).toFixed(2) + 'B';
    if (n >= 1e6)  return (n/1e6).toFixed(2) + 'M';
    if (n >= 1e4)  return (n/1e3).toFixed(1) + 'k';
    return Math.floor(n).toLocaleString('ru-RU');
  };
  const cost = u => Math.floor(u.base * Math.pow(u.growth, state.levels[u.id]));
  const cps = () => upgrades.reduce((s,u) => s + (u.cps || 0) * state.levels[u.id], 0);
  const clickPower = () => 1 + state.levels.pickaxe;

  /* ================= Save / load ================= */
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY)) ||
                  JSON.parse(localStorage.getItem('number-miner-clicker-v1'));
      if (raw && raw.levels) {
        const s = {
          ...initial, ...raw,
          levels:{...initial.levels, ...raw.levels},
          cells: raw.cells && typeof raw.cells === 'object' ? raw.cells : {},
          links: raw.links && typeof raw.links === 'object' && !Array.isArray(raw.links) ? raw.links : {},
          cars:  raw.cars  && typeof raw.cars  === 'object' ? raw.cars  : {},
          inv:   raw.inv   && typeof raw.inv   === 'object' ? raw.inv   : {},
          log: Array.isArray(raw.log) ? raw.log.slice(0,20) : []
        };
        if (Array.isArray(raw.links)) {
          s.links = {};
          for (const l of raw.links) {
            if (l && typeof l.a === 'number' && typeof l.b === 'number') {
              const key = Math.min(l.a,l.b) + '-' + Math.max(l.a,l.b);
              s.links[key] = true;
            }
          }
        }
        const OLD_TYPE_TO_MECH = {
          generator: 'gen_steam', transformer: 'tr_small',
          factory: 'fac_basic',   road: 'road', car: 'car'
        };
        for (const idx in s.cells) {
          const c = s.cells[idx];
          if (c && c.type && !c.mechId) {
            c.mechId = OLD_TYPE_TO_MECH[c.type] || 'gen_steam';
            delete c.type;
          }
        }
        if (!s.giftsClaimed || typeof s.giftsClaimed !== 'object') s.giftsClaimed = {};

        if (raw.tierIndex == null) s.tierIndex = Math.min(MAX_TIER_INDEX, Math.floor((raw.minedClicks||0)/100));
        if (raw.tierEarned == null) s.tierEarned = 0;
        if (raw.energy == null) s.energy = 0;
        if (raw.energyCap == null) s.energyCap = 1000000;
        if (raw.indMinerLevel == null) s.indMinerLevel = 0;
        if (raw.chapter2Seen == null) s.chapter2Seen = false;

        const elapsed = Math.min(7*24*3600, Math.max(0, (Date.now() - (s.last||Date.now()))/1000));
        addEarningsTo(s, cpsFrom(s) * elapsed);
        if (s.tierIndex >= CHAPTER2_UNLOCK_TIER) {
          const stats = gridStatsFrom(s);
          const oRate = factoryOreRateFrom(s);
          const mult = bonusMultiplier(s);
          const tMult = transportMultiplier(s);
          s.energy = Math.min(s.energyCap, s.energy + stats.genRate * elapsed);
          addEarningsTo(s, oRate * mult * tMult * elapsed);
          addEarningsTo(s, indMinerRateFrom(s) * elapsed);
        }
        s.last = Date.now();
        return s;
      }
    } catch(e) { console.warn('Save load failed', e); }
    return { ...initial, levels:{...initial.levels}, cells:{}, links:{}, cars:{}, inv:{}, log:[], giftsClaimed:{} };
  }
  function save() {
    state.last = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  /* ================= Chapter 1 helpers ================= */
  function cpsFrom(s) {
    return (s.levels.miner||0) + 5*(s.levels.drill||0) + 20*(s.levels.excavator||0);
  }
  function requirementForTier(index) { return TIER_REQUIREMENTS[Math.min(index, MAX_TIER_INDEX)]; }
  function addEarningsTo(target, amount) {
    if (!(amount > 0)) return;
    target.ore += amount;
    target.total += amount;
    let remaining = amount;
    while (target.tierIndex < MAX_TIER_INDEX && remaining > 0) {
      const need = requirementForTier(target.tierIndex) - target.tierEarned;
      const add = Math.min(remaining, need);
      target.tierEarned += add;
      remaining -= add;
      if (target.tierEarned + 1e-9 >= requirementForTier(target.tierIndex)) {
        target.tierIndex++;
        target.tierEarned = 0;
      }
    }
    if (target.tierIndex >= MAX_TIER_INDEX) {
      target.tierEarned = Math.min(target.tierEarned, requirementForTier(MAX_TIER_INDEX));
    }
  }
  function addEarnings(amount) { addEarningsTo(state, amount); }
  function currentTier() { return Math.min(MAX_TIER_INDEX, state.tierIndex||0); }

  /* ================= Chapter 2 helpers ================= */
  function chapter2Unlocked() { return currentTier() >= CHAPTER2_UNLOCK_TIER; }
  function cellKind(s, idx) {
    const c = s.cells[idx]; if (!c) return null;
    const def = ALL_MECH[c.mechId || c.type];
    return def ? def.kind : null;
  }
  function linksAdj(s) {
    const adj = {};
    for (const idx in s.cells) adj[idx] = [];
    for (const key in s.links) {
      if (!s.links[key]) continue;
      const parts = key.split('-');
      const a = parts[0], b = parts[1];
      if (!s.cells[a] || !s.cells[b]) continue;
      adj[a].push(b); adj[b].push(a);
    }
    return adj;
  }
  function poweredSetFrom(s) {
    const adj = linksAdj(s);
    const sources = Object.keys(s.cells).filter(i => cellKind(s, i) === 'generator');
    const powered = new Set();
    const q = [...sources];
    while (q.length) {
      const cur = q.shift();
      if (powered.has(cur)) continue;
      powered.add(cur);
      for (const nb of (adj[cur]||[])) if (!powered.has(nb)) q.push(nb);
    }
    return powered;
  }
  function loadFrom(s) {
    const powered = poweredSetFrom(s);
    let load = 0;
    for (const idx in s.cells) {
      if (cellKind(s, idx) === 'factory' && powered.has(idx)) {
        const def = ALL_MECH[s.cells[idx].mechId || s.cells[idx].type];
        load += def.use || 0;
      }
    }
    return load;
  }
  function capacityFrom(s) {
    let cap = 0;
    for (const idx in s.cells) {
      if (cellKind(s, idx) === 'transformer') {
        const def = ALL_MECH[s.cells[idx].mechId || s.cells[idx].type];
        cap += def.capacity || 0;
      }
    }
    return cap;
  }
  function factoryOreRateFrom(s) {
    const powered = poweredSetFrom(s);
    let ore = 0;
    for (const idx in s.cells) {
      if (cellKind(s, idx) === 'factory' && powered.has(idx)) {
        const def = ALL_MECH[s.cells[idx].mechId || s.cells[idx].type];
        ore += def.ore || 0;
      }
    }
    return ore;
  }
  function gridStatsFrom(s) {
    let genRate = 0;
    for (const idx in s.cells) {
      if (cellKind(s, idx) === 'generator') {
        const def = ALL_MECH[s.cells[idx].mechId || s.cells[idx].type];
        genRate += def.gen || 0;
      }
    }
    return { genRate, loadNow: loadFrom(s) };
  }
  function countCars(s) {
    let n = 0;
    for (const idx in s.cells) if (cellKind(s, idx) === 'car') n++;
    return n;
  }
  function countRoads(s) {
    let n = 0;
    for (const idx in s.cells) if (cellKind(s, idx) === 'road') n++;
    return n;
  }
  function transportMultiplier(s) {
    const cars = countCars(s), roads = countRoads(s);
    if (cars <= 0 || roads <= 0) return 1;
    return 1 + 0.2 * cars;
  }
  function bonusMultiplier(s) {
    const factories = Object.keys(s.cells).filter(i => cellKind(s, i) === 'factory');
    if (!factories.length) return 1;
    const powered = poweredSetFrom(s);
    const allPowered = factories.every(i => powered.has(i));
    const overloaded = loadFrom(s) > capacityFrom(s);
    const hasTransport = countCars(s) > 0 && countRoads(s) > 0;
    if (allPowered && !overloaded && hasTransport) return 3;
    return 1;
  }
  function indMinerRateFrom(s) { return 2 * (s.indMinerLevel||0); }
  function indMinerCost(s) { return Math.floor(20000 * Math.pow(1.6, s.indMinerLevel||0)); }
  function logEvent(text) {
    state.log.unshift({ t: Date.now(), text });
    state.log = state.log.slice(0, 20);
  }

  /* ================= Render ================= */
  function render() {
    if (PAGE === 'mine') renderMine();
    else if (PAGE === 'industry') renderIndustry();
    else if (PAGE === 'gifts') renderGifts();
  }

  function renderMine() {
    if (PAGE !== 'mine') return;
    $('oreCount').textContent = fmt(state.ore);
    $('perClick').textContent = fmt(clickPower());
    $('perSecond').textContent = fmt(cps());

    const ti = currentTier();
    const tier = oreTiers[ti];
    const req = requirementForTier(ti);
    const progress = ti === MAX_TIER_INDEX ? 100 : Math.min(100, (state.tierEarned / req) * 100);

    $('depth').textContent = String(ti + 1).padStart(2, '0');
    $('oreName').textContent = tier.name;
    $('oreDescription').textContent = tier.description;
    $('tierProgress').textContent = ti === MAX_TIER_INDEX
      ? 'MAX' : `${fmt(state.tierEarned)} / ${fmt(req)} ORE`;
    $('tierProgressBar').style.width = progress + '%';
    $('tierNumber').textContent = `${ti + 1} / 15`;
    $('oreSvg').style.setProperty('--ore-color', tier.color);
    $('oreSvg').style.filter = `drop-shadow(0 18px 13px #0002) grayscale(${ti === 0 ? 1 : 0})`;
    $('oreSvg').setAttribute('aria-label', tier.name);
    $('combo').textContent = 'x' + combo.toFixed(1);
    $('sessionNumber').textContent = String(state.depth).padStart(2, '0');

    const ownedLevels = Object.values(state.levels).reduce((a,b)=>a+b,0);
    $('upgradeCount').textContent = ownedLevels + ' УРОВНЕЙ';
    $('upgradeList').innerHTML = upgrades.map(u => {
      const price = cost(u), can = state.ore >= price, level = state.levels[u.id];
      return `<article class="upgrade">
        <div class="upgrade-icon">${u.icon}</div>
        <div><div class="upgrade-name">${u.name}</div><div class="upgrade-desc">${u.desc}</div><div class="upgrade-level">УРОВЕНЬ ${level}</div></div>
        <button class="buy-button" data-buy="${u.id}" ${can?'':'disabled'}>КУПИТЬ<span class="buy-price">${fmt(price)} ◈</span></button>
      </article>`;
    }).join('');

    const navInd = $('navIndustry');
    if (navInd) navInd.setAttribute('aria-disabled', chapter2Unlocked() ? 'false' : 'true');

    const alertEl = $('chapterAlert');
    if (alertEl && chapter2Unlocked() && !state.chapter2Seen) {
      alertEl.hidden = false;
    }
  }

  function renderIndustry() {
    if (PAGE !== 'industry') return;

    const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    const setHTML = (id, v) => { const el = $(id); if (el) el.innerHTML = v; };
    const setStyle = (id, p, v) => { const el = $(id); if (el) el.style[p] = v; };
    const setHidden = (id, v) => { const el = $(id); if (el) el.hidden = v; };

    setText('oreCount', fmt(state.ore));
    setText('energyMini', fmt(state.energy));
    setText('bonusMini', '×' + bonusMultiplier(state));
    setText('toolWireCost', fmt(WIRE_COST));

    renderMechList();
    renderGrid();
    renderCars();

    const stats = gridStatsFrom(state);
    const overloaded = stats.loadNow > capacityFrom(state);
    const mult = bonusMultiplier(state);
    const tMult = transportMultiplier(state);

    setText('energyCount', fmt(state.energy));
    setText('energyPerSec', fmt(stats.genRate));
    setText('loadNow', fmt(stats.loadNow));
    setText('loadMax', fmt(capacityFrom(state)));
    setStyle('energyBar', 'width', Math.min(100, (state.energy / state.energyCap) * 100) + '%');
    setText('factoryIncome', fmt(factoryOreRateFrom(state) * tMult));
    setText('bonusMult', '×' + mult);
    setStyle('energyBar', 'background', overloaded ? '#b33' : (mult > 1 ? '#1f7a3f' : '#171717'));
    setHidden('overloadBanner', !overloaded);
    setHidden('bonusBanner', !(mult > 1));

    const price = indMinerCost(state);
    setText('indMinerLevel', state.indMinerLevel);
    setText('indMinerRate', fmt(indMinerRateFrom(state)));
    setText('indMinerPrice', fmt(price));
    const buyEl = $('indMinerBuy');
    if (buyEl) {
      buyEl.disabled = state.ore < price;
      const bp = buyEl.querySelector('.buy-price');
      if (bp) bp.textContent = fmt(price) + ' ◈';
    }

    setHTML('indLog', state.log.length
      ? state.log.map(e => `<p class="ind-log-line">• ${e.text}</p>`).join('')
      : '<p class="ind-desc">События индустриализации появятся здесь.</p>');
  }

  function renderMechList() {
    const listEl = $('mechList'); if (!listEl) return;

    const groups = [
      { title:'Генераторы',     kind:'generator',   items: GENERATORS },
      { title:'Трансформаторы', kind:'transformer', items: TRANSFORMERS },
      { title:'Заводы',         kind:'factory',     items: FACTORIES },
      { title:'Транспорт',      kind:'transport',   items: [ROAD_DEF, CAR_DEF] }
    ];

    const html = groups.map(g => {
      let items = g.items;
      if (mechFilter !== 'all') {
        if (g.kind === 'transport') items = items.filter(it => it.kind === mechFilter);
        else if (g.kind !== mechFilter) items = [];
      }
      if (!items.length) return '';
      return `<div class="mech-group-title">${g.title}</div>` +
        items.map(d => {
          const owned = state.inv[d.id] || 0;
          const can = state.ore >= d.cost;
          const stats = d.kind === 'generator' ? `+${d.gen} ENERGY`
                       : d.kind === 'transformer' ? `+${d.capacity} лимит`
                       : d.kind === 'factory' ? `+${fmt(d.ore)} ORE / ${d.use} ед.`
                       : d.kind === 'road' ? 'связывает завод с транспортом'
                       : '+20% к доходу';
          const placeActive = (selectedTool === d.id) ? ' active' : '';
          return `<div class="mech-item">
            <div class="mech-item-top">
              <div class="mech-item-icon type-${d.kind}">${d.icon}</div>
              <div style="flex:1">
                <div class="mech-item-name">${d.label}</div>
                <div class="mech-item-desc">${stats}</div>
              </div>
            </div>
            <div class="mech-item-stats"><span>В наличии: <b>${owned}</b></span><span>${fmt(d.cost)} ◈</span></div>
            <div class="mech-item-actions">
              <button class="buy-button" data-mech="${d.id}" ${can?'':'disabled'}>КУПИТЬ</button>
              <button class="buy-button btn-place${placeActive}" data-place="${d.id}" ${owned>0?'':'disabled'}>ПОСТАВИТЬ</button>
            </div>
          </div>`;
        }).join('');
    }).join('');
    listEl.innerHTML = html || '<p class="ind-desc">Нет механизмов в этой категории.</p>';
  }

  function renderGrid() {
    const grid = $('grid'); if (!grid) return;
    grid.innerHTML = '';
    for (let i = 0; i < GRID_SIZE; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.idx = i;
      const c = state.cells[i];
      if (c) {
        const def = ALL_MECH[c.mechId || c.type];
        if (def) {
          cell.classList.add('occupied', 'type-' + def.kind);
          cell.innerHTML = `<span class="cell-svg">${def.icon}</span>`;
        }
      }
      if (pendingLinkFrom === i) cell.classList.add('link-source');
      grid.append(cell);
    }

    const svg = $('gridLinks'); if (!svg) return;
    svg.innerHTML = '';
    const gridRect = grid.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${gridRect.width} ${gridRect.height}`);
    const overloaded = loadFrom(state) > capacityFrom(state);
    for (const key in state.links) {
      if (!state.links[key]) continue;
      const parts = key.split('-');
      const a = parts[0], b = parts[1];
      const ca = grid.children[a], cb = grid.children[b];
      if (!ca || !cb) continue;
      const ra = ca.getBoundingClientRect();
      const rb = cb.getBoundingClientRect();
      const x1 = ra.left + ra.width/2 - gridRect.left;
      const y1 = ra.top + ra.height/2 - gridRect.top;
      const x2 = rb.left + rb.width/2 - gridRect.left;
      const y2 = rb.top + rb.height/2 - gridRect.top;
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      if (overloaded) line.classList.add('overloaded');
      svg.append(line);
    }
  }

  function renderCars() {
    const layer = $('carsLayer'); if (!layer) return;
    const grid = $('grid'); if (!grid) return;
    const carCells = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      if (cellKind(state, i) === 'car') carCells.push(i);
    }
    if (!carCells.length) { layer.innerHTML = ''; return; }

    const gridRect = grid.getBoundingClientRect();
    const cellW = gridRect.width / GRID_COLS;
    const cellH = gridRect.height / GRID_ROWS;

    let html = '';
    for (const ci of carCells) {
      const col = ci % GRID_COLS;
      const row = Math.floor(ci / GRID_COLS);
      const x = col * cellW + cellW/2;
      const y = row * cellH + cellH/2;
      const phase = (Date.now()/8 + ci*37) % 2;
      const offset = Math.sin(phase * Math.PI) * 4;
      html += `<div class="car-sprite" style="left:${x-7+offset}px;top:${y-7}px">${CAR_DEF.icon}</div>`;
    }
    layer.innerHTML = html;
  }

  /* ================= Gift Market ================= */
  const GIFT_ICON = `<svg viewBox="0 0 32 32" fill="none">
    <path d="M4 12h24v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12z" fill="#ffffffcc"/>
    <path d="M2 8h28v6H2z" fill="#ffffffdd"/>
    <path d="M16 8v22" stroke="#00000033" stroke-width="2"/>
    <path d="M16 8c-3 0-6-1-6-4s5-3 6 4c1-7 6-7 6-4s-3 4-6 4z" fill="#ffffffaa"/>
  </svg>`;

  function renderGifts() {
    if (PAGE !== 'gifts') return;

    const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };

    setText('oreCount', fmt(state.ore));
    setText('depthMini', String(currentTier() + 1).padStart(2, '0'));

    const grid = $('giftGrid'); if (!grid) return;
    const countEl = $('giftCount');
    const miniEl = $('giftCountMini');

    const claimed = state.giftsClaimed || {};
    const claimedCount = Object.keys(claimed).filter(k => claimed[k]).length;
    if (countEl) countEl.textContent = claimedCount + ' / ' + oreTiers.length;
    if (miniEl) miniEl.textContent = claimedCount + ' / ' + oreTiers.length;

    grid.innerHTML = oreTiers.map((tier, i) => {
      const price = TIER_REQUIREMENTS[i];
      const isClaimed = !!claimed[i];
      const can = !isClaimed && state.ore >= price;
      const btnLabel = isClaimed ? '✓ ПОЛУЧЕНО' : 'ЗАБРАТЬ';
      const btnClass = isClaimed ? 'gift-buy claimed' : 'gift-buy';
      return `<div class="gift-card${isClaimed ? ' claimed' : ''}" style="--gift-color:${tier.color}">
        <div class="gift-icon">${GIFT_ICON}</div>
        <div class="gift-name">${tier.name}</div>
        <div class="gift-desc">${tier.description}</div>
        <div class="gift-price">ЦЕНА: <b>${fmt(price)}</b> ◈</div>
        <button class="${btnClass}" data-gift="${i}" ${isClaimed ? 'disabled' : (can ? '' : 'disabled')}>${btnLabel}</button>
      </div>`;
    }).join('');
  }

  /* ================= Mining action ================= */
  function spawnFloat(x,y,amount) {
    const layer = $('floatingLayer'); if (!layer) return;
    const t = document.createElement('span');
    t.className = 'float-text'; t.textContent = '+' + fmt(amount);
    t.style.left = x + 'px'; t.style.top = y + 'px'; layer.append(t);
    for (let i=0;i<5;i++) {
      const chip = document.createElement('i');
      chip.className = 'float-chip';
      chip.style.left = x + 'px'; chip.style.top = y + 'px';
      chip.style.setProperty('--dx', (Math.random()*110-55)+'px');
      chip.style.setProperty('--dy', (Math.random()*-105-15)+'px');
      layer.append(chip);
      setTimeout(()=>chip.remove(), 800);
    }
    setTimeout(()=>t.remove(), 900);
  }

  function mine(event) {
    const now = Date.now();
    combo = now - lastClick < 650 ? Math.min(3, combo + .2) : 1;
    lastClick = now;
    const amount = clickPower() * combo;
    const before = currentTier();
    addEarnings(amount);
    state.minedClicks = (state.minedClicks||0) + 1;
    const after = currentTier();

    const rect = $('mineStage').getBoundingClientRect();
    const x = (event.clientX || rect.left + rect.width/2) - rect.left;
    const y = (event.clientY || rect.top + rect.height/2) - rect.top;
    spawnFloat(x, y, amount);

    if (after > before) {
      const notice = document.createElement('div');
      notice.className = 'tier-unlock';
      notice.innerHTML = `<span>НОВАЯ РУДА</span><strong>${oreTiers[after].name}</strong>`;
      $('mineStage').append(notice);
      setTimeout(()=>notice.remove(), 1900);
    }
    $('mineButton').animate([{transform:'scale(1)'},{transform:'scale(.92)'},{transform:'scale(1)'}], {duration:130});
    render();
  }

  /* ================= Page init ================= */
  if (PAGE === 'mine') {
    const mineBtn = $('mineButton');
    if (mineBtn) mineBtn.addEventListener('click', mine);

    const upgList = $('upgradeList');
    if (upgList) upgList.addEventListener('click', e => {
      const btn = e.target.closest('[data-buy]'); if (!btn) return;
      const u = upgrades.find(x => x.id === btn.dataset.buy);
      const price = cost(u);
      if (state.ore < price) return;
      state.ore -= price; state.levels[u.id]++;
      render(); save();
    });

    const closeAlert = () => {
      state.chapter2Seen = true;
      const a = $('chapterAlert'); if (a) a.hidden = true;
      save();
    };
    const later = $('chapterAlertLater');
    if (later) later.addEventListener('click', closeAlert);
    const backdrop = document.querySelector('.chapter-alert-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeAlert);
  }

  if (PAGE === 'industry') {
    const mechListEl = $('mechList');
    if (mechListEl) mechListEl.addEventListener('click', e => {
      const placeBtn = e.target.closest('[data-place]');
      if (placeBtn) {
        const id = placeBtn.dataset.place;
        const owned = state.inv[id] || 0;
        if (owned <= 0) return;
        selectedTool = (selectedTool === id) ? null : id;
        pendingLinkFrom = null;
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        const hint = $('gridHint');
        if (hint) hint.textContent = selectedTool
          ? `Выбран «${ALL_MECH[id].label}». Кликни по пустой ячейке, чтобы поставить.`
          : 'Выбери механизм → «Поставить» → кликни по ячейке.';
        renderIndustry();
        return;
      }
      const buyBtn = e.target.closest('[data-mech]');
      if (buyBtn) {
        const id = buyBtn.dataset.mech;
        const def = ALL_MECH[id]; if (!def) return;
        if (state.ore < def.cost) return;
        state.ore -= def.cost;
        state.inv[id] = (state.inv[id] || 0) + 1;
        logEvent(`Куплен: ${def.label}`);
        render(); save();
      }
    });

    const tabs = $('mechFilterTabs');
    if (tabs) {
      tabs.addEventListener('click', e => {
        const t = e.target.closest('.mech-tab'); if (!t) return;
        mechFilter = t.dataset.filter;
        tabs.querySelectorAll('.mech-tab').forEach(b => b.classList.toggle('active', b === t));
        renderMechList();
      });
    }

    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b === btn));
        selectedTool = (selectedTool === tool) ? null : tool;
        if (selectedTool === null) btn.classList.remove('active');
        pendingLinkFrom = null;
        const hint = $('gridHint');
        if (!hint) return;
        if (selectedTool === 'wire') hint.textContent = 'Кликни по первой постройке, затем по второй, чтобы проложить провод.';
        else if (selectedTool === 'sell') hint.textContent = 'Кликни по постройке, чтобы снести (возврат 50%).';
        else hint.textContent = 'Выбери механизм → «Поставить» → кликни по ячейке.';
        renderIndustry();
      });
    });

    const gridEl = $('grid');
    if (gridEl) gridEl.addEventListener('click', e => {
      const cell = e.target.closest('.cell'); if (!cell) return;
      const idx = cell.dataset.idx;
      const existing = state.cells[idx];
      const hint = $('gridHint');

      if (selectedTool === 'wire') {
        if (!existing) { if (hint) hint.textContent = 'Провод можно проложить только между постройками.'; return; }
        if (pendingLinkFrom === null) {
          pendingLinkFrom = idx;
          if (hint) hint.textContent = 'Выбрана первая точка. Кликни по второй постройке.';
          renderIndustry();
          return;
        }
        if (pendingLinkFrom === idx) {
          pendingLinkFrom = null;
          if (hint) hint.textContent = 'Отменено. Кликни по первой постройке.';
          renderIndustry();
          return;
        }
        const a = pendingLinkFrom, b = idx;
        const key = (a < b) ? a + '-' + b : b + '-' + a;
        if (state.links[key]) {
          if (hint) hint.textContent = 'Эти постройки уже соединены.';
          pendingLinkFrom = null; renderIndustry(); return;
        }
        if (state.ore < WIRE_COST) { if (hint) hint.textContent = 'Недостаточно ORE для провода.'; return; }
        state.ore -= WIRE_COST;
        state.links[key] = true;
        logEvent('Проложен провод');
        pendingLinkFrom = null;
        if (hint) hint.textContent = 'Провод проложен.';
        render(); save();
        return;
      }

      if (selectedTool === 'sell') {
        if (!existing) return;
        const def = ALL_MECH[existing.mechId || existing.type];
        const refund = Math.floor(def.cost * 0.5);
        state.ore += refund;
        delete state.cells[idx];
        for (const key in state.links) {
          const parts = key.split('-');
          if (parts[0] === idx || parts[1] === idx) delete state.links[key];
        }
        logEvent(`Снесено: ${def.label} (возврат ${fmt(refund)} ORE)`);
        render(); save();
        return;
      }

      if (selectedTool && ALL_MECH[selectedTool]) {
        if (existing) { if (hint) hint.textContent = 'Ячейка занята.'; return; }
        const def = ALL_MECH[selectedTool];
        const have = state.inv[selectedTool] || 0;
        if (have <= 0) {
          if (hint) hint.textContent = 'Нет в наличии — купи механизм в списке слева.';
          return;
        }
        state.inv[selectedTool] = have - 1;
        state.cells[idx] = { mechId: selectedTool, level: 1 };
        logEvent(`Установлен: ${def.label}`);
        if ((state.inv[selectedTool] || 0) <= 0) selectedTool = null;
        render(); save();
        return;
      }

      if (existing) {
        const def = ALL_MECH[existing.mechId || existing.type];
        if (hint && def) hint.textContent = `${def.label} (ур. ${existing.level})`;
      }
    });

    const indMinerBuy = $('indMinerBuy');
    if (indMinerBuy) indMinerBuy.addEventListener('click', () => {
      const price = indMinerCost(state);
      if (state.ore < price) return;
      state.ore -= price;
      state.indMinerLevel++;
      logEvent(`Промышленный шахтёр улучшен до ур. ${state.indMinerLevel}`);
      render(); save();
    });
  }

  if (PAGE === 'gifts') {
    const giftGrid = $('giftGrid');
    if (giftGrid) giftGrid.addEventListener('click', e => {
      const btn = e.target.closest('[data-gift]'); if (!btn) return;
      const idx = Number(btn.dataset.gift);
      if (!state.giftsClaimed) state.giftsClaimed = {};
      if (state.giftsClaimed[idx]) return;
      const price = TIER_REQUIREMENTS[idx];
      if (state.ore < price) return;
      state.ore -= price;
      state.giftsClaimed[idx] = true;
      logEvent(`Получен подарок: ${oreTiers[idx].name}`);
      render(); save();
    });
  }

  const resetBtn = $('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!confirm('Сбросить весь прогресс? Это действие нельзя отменить.')) return;
      state = { ...initial, levels:{...initial.levels}, cells:{}, links:{}, cars:{}, inv:{}, log:[], giftsClaimed:{} };
      combo = 1; selectedTool = null; pendingLinkFrom = null;
      save(); render();
    });
  }

  /* ================= Game loop ================= */
  let overloadCheckAccum = 0;
  setInterval(() => {
    if (cps() > 0) addEarnings(cps() / 4);

    if (chapter2Unlocked()) {
      const stats = gridStatsFrom(state);
      const cap = capacityFrom(state);
      const overloaded = stats.loadNow > cap;
      const mult = bonusMultiplier(state);
      const tMult = transportMultiplier(state);

      if (stats.genRate > 0) {
        state.energy = Math.min(state.energyCap, state.energy + stats.genRate / 4);
      }
      if (state.energy > 0) {
        const oRate = factoryOreRateFrom(state);
        if (oRate > 0) {
          addEarnings(oRate * mult * tMult / 4);
          state.energy = Math.max(0, state.energy - Math.min(stats.loadNow/4, state.energy));
        }
      }
      if (indMinerRateFrom(state) > 0) addEarnings(indMinerRateFrom(state) / 4);

      if (overloaded) {
        overloadCheckAccum += 0.25;
        if (overloadCheckAccum >= 1) {
          overloadCheckAccum = 0;
          if (Math.random() < 0.45) {
            const candidates = Object.keys(state.cells).filter(i => {
              const k = cellKind(state, i);
              return k === 'factory' || k === 'transformer';
            });
            if (candidates.length) {
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              const def = ALL_MECH[state.cells[pick].mechId || state.cells[pick].type];
              delete state.cells[pick];
              for (const key in state.links) {
                const parts = key.split('-');
                if (parts[0] === pick || parts[1] === pick) delete state.links[key];
              }
              logEvent(`💥 Перегрузка! Взорван ${def.label}.`);
            }
          }
        }
      } else {
        overloadCheckAccum = 0;
      }

      renderCars();
    }
    render();
  }, 250);

  setInterval(save, 5000);
  window.addEventListener('pagehide', save);

  render(); save();

    // ===== Мобильный аккордеон механизмов =====
    // ===== Аккордеон механизмов =====
  const mechToggle = document.getElementById('mechToggle');
  const mechPanel  = document.getElementById('mechPanel');
  if (mechToggle && mechPanel) {
    const isMobile = () => window.matchMedia('(max-width: 760px)').matches;

    // По умолчанию ВЕЗДЕ развёрнуто. На мобилке можно свернуть вручную.
    mechPanel.classList.remove('collapsed');
    mechToggle.setAttribute('aria-expanded', 'true');

    mechToggle.addEventListener('click', () => {
      const willCollapse = !mechPanel.classList.contains('collapsed');
      mechPanel.classList.toggle('collapsed', willCollapse);
      mechToggle.setAttribute('aria-expanded', String(!willCollapse));

      if (!willCollapse) {
        // развернули — прокрутим к панели, чтобы список был виден
        setTimeout(() => {
          mechPanel.scrollIntoView({ behavior:'smooth', block:'start' });
        }, 60);
      }
    });

    // Если окно расширили до десктопа — принудительно разворачиваем
    window.addEventListener('resize', () => {
      if (!isMobile()) {
        mechPanel.classList.remove('collapsed');
        mechToggle.setAttribute('aria-expanded', 'true');
      }
    });
  }
})();
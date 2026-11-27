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

  /* ================= Chapter 2: grid ================= */
  const GRID_SIZE = 7 * 5;
  const BUILD_DEFS = {
    generator:   { icon:'♨', label:'Генератор',      cost:20000,  gen:5, capacity:0,  use:0 },
    transformer: { icon:'⚡', label:'Трансформатор',  cost:50000,  gen:0, capacity:25, use:0 },
    factory:     { icon:'▤', label:'Завод',          cost:100000, gen:0, capacity:0,  use:10, ore:100 }
  };
  const WIRE_COST = 10000;

  /* ================= State ================= */
  const initial = {
    ore:0, total:0, depth:1, minedClicks:0,
    tierIndex:0, tierEarned:0,
    levels:{pickaxe:0,miner:0,drill:0,excavator:0},
    last:Date.now(),
    energy:0, energyCap:1000,
    cells:{}, links:[],
    indMinerLevel:0, overloadTimer:0,
    log:[],
    chapter2Seen:false,
    inv:{ generator:0, transformer:0, factory:0 }
  };

  let state = load();
  let combo = 1, lastClick = 0;
  let selectedTool = null;
  let pendingLinkFrom = null;

  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(n).toLocaleString('ru-RU');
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
          links: Array.isArray(raw.links) ? raw.links : [],
          inv: { ...initial.inv, ...(raw.inv || {}) },
          log: Array.isArray(raw.log) ? raw.log.slice(0,20) : []
        };
        if (raw.tierIndex == null) s.tierIndex = Math.min(MAX_TIER_INDEX, Math.floor((raw.minedClicks||0)/100));
        if (raw.tierEarned == null) s.tierEarned = 0;
        if (raw.energy == null) s.energy = 0;
        if (raw.energyCap == null) s.energyCap = 1000;
        if (raw.indMinerLevel == null) s.indMinerLevel = 0;
        if (raw.overloadTimer == null) s.overloadTimer = 0;
        if (raw.chapter2Seen == null) s.chapter2Seen = false;

        const elapsed = Math.min(7*24*3600, Math.max(0, (Date.now() - (s.last||Date.now()))/1000));
        addEarningsTo(s, cpsFrom(s) * elapsed);
        if (s.tierIndex >= CHAPTER2_UNLOCK_TIER) {
          const { genRate, loadNow } = gridStatsFrom(s);
          const oRate = factoryOreRateFrom(s);
          const mult = bonusMultiplier(s);
          s.energy = Math.min(s.energyCap, s.energy + genRate * elapsed);
          if (loadNow <= capacityFrom(s)) addEarningsTo(s, oRate * mult * elapsed);
          addEarningsTo(s, indMinerRateFrom(s) * elapsed);
        }
        s.last = Date.now();
        return s;
      }
    } catch(e) { console.warn('Save load failed', e); }
    return { ...initial, levels:{...initial.levels}, cells:{}, links:[], inv:{...initial.inv}, log:[] };
  }
  function save() {
    state.last = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  /* ================= Chapter 1 helpers ================= */
  function cpsFrom(s) {
    return (s.levels.miner||0) + 5*(s.levels.drill||0) + 20*(s.levels.excavator||0);
  }
  function requirementForTier(index) {
    return TIER_REQUIREMENTS[Math.min(index, MAX_TIER_INDEX)];
  }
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
  function gridStatsFrom(s) {
    let genRate = 0;
    for (const idx in s.cells) {
      const c = s.cells[idx]; if (!c) continue;
      const def = BUILD_DEFS[c.type]; if (def) genRate += def.gen || 0;
    }
    return { genRate, loadNow: loadFrom(s) };
  }
  function loadFrom(s) {
    const adj = {};
    for (const idx in s.cells) adj[idx] = [];
    for (const {a,b} of s.links) {
      if (!s.cells[a] || !s.cells[b]) continue;
      adj[a].push(b); adj[b].push(a);
    }
    const sources = Object.keys(s.cells).filter(i => s.cells[i].type === 'generator');
    const powered = new Set();
    const q = [...sources];
    while (q.length) {
      const cur = q.shift();
      if (powered.has(cur)) continue;
      powered.add(cur);
      for (const nb of (adj[cur]||[])) if (!powered.has(nb)) q.push(nb);
    }
    let load = 0;
    for (const idx in s.cells) {
      if (s.cells[idx].type === 'factory' && powered.has(idx)) load += BUILD_DEFS.factory.use;
    }
    return load;
  }
  function capacityFrom(s) {
    let cap = 0;
    for (const idx in s.cells) {
      const c = s.cells[idx]; if (!c) continue;
      const def = BUILD_DEFS[c.type]; if (def) cap += def.capacity || 0;
    }
    return cap;
  }
  function poweredSetFrom(s) {
    const adj = {};
    for (const idx in s.cells) adj[idx] = [];
    for (const {a,b} of s.links) {
      if (!s.cells[a] || !s.cells[b]) continue;
      adj[a].push(b); adj[b].push(a);
    }
    const sources = Object.keys(s.cells).filter(i => s.cells[i].type === 'generator');
    const powered = new Set();
    const q = [...sources];
    while (q.length) {
      const cur = q.shift();
      if (powered.has(cur)) continue;
      powered.add(cur);
      for (const nb of adj[cur]) if (!powered.has(nb)) q.push(nb);
    }
    return powered;
  }
  function factoryOreRateFrom(s) {
    const powered = poweredSetFrom(s);
    let ore = 0;
    for (const idx in s.cells) {
      if (s.cells[idx].type === 'factory' && powered.has(idx)) ore += BUILD_DEFS.factory.ore;
    }
    return ore;
  }
  // Автоматизация: ×3, если все заводы запитаны, нагрузка ≤ лимита и есть хотя бы один трансформатор
  function bonusMultiplier(s) {
    const factories = Object.keys(s.cells).filter(i => s.cells[i].type === 'factory');
    if (!factories.length) return 1;
    const powered = poweredSetFrom(s);
    const allPowered = factories.every(i => powered.has(i));
    const overloaded = loadFrom(s) > capacityFrom(s);
    const hasTransformer = Object.keys(s.cells).some(i => s.cells[i].type === 'transformer');
    if (allPowered && !overloaded && hasTransformer) return 3;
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
    else renderIndustry();
  }

  /* --------- Страница 1: шахта --------- */
  function renderMine() {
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

    if (chapter2Unlocked() && !state.chapter2Seen) {
      $('chapterAlert').hidden = false;
    }
  }

  /* --------- Страница 2: завод --------- */
  function renderIndustry() {
    $('oreCount').textContent = fmt(state.ore);
    $('energyMini').textContent = fmt(state.energy);
    $('bonusMini').textContent = '×' + bonusMultiplier(state);

    $('toolGenCost').textContent = fmt(BUILD_DEFS.generator.cost);
    $('toolTrCost').textContent = fmt(BUILD_DEFS.transformer.cost);
    $('toolFacCost').textContent = fmt(BUILD_DEFS.factory.cost);
    $('toolWireCost').textContent = fmt(WIRE_COST);

    // Меню механизмов
    renderMechList();

    // Сетка
    const grid = $('grid');
    grid.innerHTML = '';
    for (let i = 0; i < GRID_SIZE; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.idx = i;
      const c = state.cells[i];
      if (c) {
        cell.classList.add('occupied', 'type-' + c.type);
        cell.innerHTML = `<span>${BUILD_DEFS[c.type].icon}</span><span class="cell-level">ур.${c.level||1}</span>`;
      }
      if (pendingLinkFrom === i) cell.classList.add('link-source');
      grid.append(cell);
    }

    // Связи
    const svg = $('gridLinks');
    svg.innerHTML = '';
    const gridRect = grid.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${gridRect.width} ${gridRect.height}`);
    const stats = gridStatsFrom(state);
    const overloaded = stats.loadNow > capacityFrom(state);

    for (const {a,b} of state.links) {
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

    const eRate = stats.genRate;
    const loadNow = stats.loadNow;
    const loadMax = capacityFrom(state);
    const mult = bonusMultiplier(state);
    $('energyCount').textContent = fmt(state.energy);
    $('energyPerSec').textContent = fmt(eRate);
    $('loadNow').textContent = fmt(loadNow);
    $('loadMax').textContent = fmt(loadMax);
    $('energyBar').style.width = Math.min(100, (state.energy / state.energyCap) * 100) + '%';
    $('factoryIncome').textContent = fmt(factoryOreRateFrom(state));
    $('bonusMult').textContent = '×' + mult;
    $('energyBar').style.background = (loadNow > loadMax) ? '#b33' : (mult > 1 ? '#1f7a3f' : '#171717');
    $('overloadBanner').hidden = !(loadNow > loadMax);
    $('bonusBanner').hidden = !(mult > 1);

    const price = indMinerCost(state);
    $('indMinerLevel').textContent = state.indMinerLevel;
    $('indMinerRate').textContent = fmt(indMinerRateFrom(state));
    $('indMinerPrice').textContent = fmt(price);
    $('indMinerBuy').disabled = state.ore < price;
    $('indMinerBuy').querySelector('.buy-price').textContent = fmt(price) + ' ◈';

    $('indLog').innerHTML = state.log.length
      ? state.log.map(e => `<p class="ind-log-line">• ${e.text}</p>`).join('')
      : '<p class="ind-desc">События индустриализации появятся здесь.</p>';
  }

  function renderMechList() {
    const defs = [
      { key:'generator',   name:'Генератор',      desc:'Даёт +5 ENERGY / сек',       stats:'Генерация +5' },
      { key:'transformer', name:'Трансформатор',  desc:'Повышает лимит нагрузки +25', stats:'Лимит +25' },
      { key:'factory',     name:'Завод',          desc:'Даёт +100 ORE / сек, ест 10', stats:'Доход +100 / нагрузка 10' }
    ];
    $('mechList').innerHTML = defs.map(d => {
      const def = BUILD_DEFS[d.key];
      const owned = state.inv[d.key] || 0;
      const can = state.ore >= def.cost;
      return `<div class="mech-item">
        <div class="mech-item-top">
          <div class="mech-item-icon type-${d.key}">${def.icon}</div>
          <div>
            <div class="mech-item-name">${d.name}</div>
            <div class="mech-item-desc">${d.desc}</div>
          </div>
        </div>
        <div class="mech-item-stats"><span>${d.stats}</span><span>В наличии: <b>${owned}</b></span></div>
        <button class="buy-button" data-mech="${d.key}" ${can?'':'disabled'}>КУПИТЬ<span class="buy-price">${fmt(def.cost)} ◈</span></button>
      </div>`;
    }).join('');
  }

  /* ================= Общие действия ================= */
  function spawnFloat(x,y,amount) {
    const layer = $('floatingLayer');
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

  /* ================= Инициализация страниц ================= */
  if (PAGE === 'mine') {
    $('mineButton').addEventListener('click', mine);

    $('upgradeList').addEventListener('click', e => {
      const btn = e.target.closest('[data-buy]'); if (!btn) return;
      const u = upgrades.find(x => x.id === btn.dataset.buy);
      const price = cost(u);
      if (state.ore < price) return;
      state.ore -= price; state.levels[u.id]++;
      render(); save();
    });

    const closeAlert = () => {
      state.chapter2Seen = true;
      $('chapterAlert').hidden = true;
      save();
    };
    const later = $('chapterAlertLater');
    if (later) later.addEventListener('click', closeAlert);
    const backdrop = document.querySelector('.chapter-alert-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeAlert);
  }

  if (PAGE === 'industry') {
    // Покупка механизма в меню
    $('mechList').addEventListener('click', e => {
      const btn = e.target.closest('[data-mech]'); if (!btn) return;
      const key = btn.dataset.mech;
      const def = BUILD_DEFS[key];
      if (state.ore < def.cost) return;
      state.ore -= def.cost;
      state.inv[key] = (state.inv[key] || 0) + 1;
      logEvent(`Куплен механизм: ${def.label}`);
      render(); save();
    });

    // Инструменты
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b === btn));
        selectedTool = (selectedTool === tool) ? null : tool;
        if (selectedTool === null) btn.classList.remove('active');
        pendingLinkFrom = null;
        if (selectedTool === 'wire') {
          $('gridHint').textContent = 'Кликни по первой постройке, затем по второй, чтобы проложить провод.';
        } else if (selectedTool === 'sell') {
          $('gridHint').textContent = 'Кликни по постройке, чтобы снести (возврат 50%).';
        } else if (selectedTool) {
          $('gridHint').textContent = `Кликни по пустой ячейке, чтобы поставить: ${BUILD_DEFS[selectedTool].label}.`;
        } else {
          $('gridHint').textContent = 'Выбери инструмент и кликни по ячейке.';
        }
        renderIndustry();
      });
    });

    // Клик по сетке
    $('grid').addEventListener('click', e => {
      const cell = e.target.closest('.cell'); if (!cell) return;
      const idx = Number(cell.dataset.idx);
      const existing = state.cells[idx];

      if (selectedTool === 'wire') {
        if (!existing) { $('gridHint').textContent = 'Провод можно проложить только между постройками.'; return; }
        if (pendingLinkFrom === null) {
          pendingLinkFrom = idx;
          $('gridHint').textContent = 'Выбрана первая точка. Кликни по второй постройке.';
          renderIndustry();
          return;
        }
        if (pendingLinkFrom === idx) {
          pendingLinkFrom = null;
          $('gridHint').textContent = 'Отменено. Кликни по первой постройке.';
          renderIndustry();
          return;
        }
        const dup = state.links.some(l =>
          (l.a === pendingLinkFrom && l.b === idx) || (l.a === idx && l.b === pendingLinkFrom)
        );
        if (dup) {
          $('gridHint').textContent = 'Эти постройки уже соединены.';
          pendingLinkFrom = null; renderIndustry(); return;
        }
        if (state.ore < WIRE_COST) { $('gridHint').textContent = 'Недостаточно ORE для провода.'; return; }
        state.ore -= WIRE_COST;
        state.links.push({ a: pendingLinkFrom, b: idx });
        logEvent('Проложен провод');
        pendingLinkFrom = null;
        $('gridHint').textContent = 'Провод проложен. Выбери следующую пару.';
        render(); save();
        return;
      }

      if (selectedTool === 'sell') {
        if (!existing) return;
        const def = BUILD_DEFS[existing.type];
        const refund = Math.floor(def.cost * 0.5);
        state.ore += refund;
        delete state.cells[idx];
        state.links = state.links.filter(l => l.a !== idx && l.b !== idx);
        logEvent(`Снесено: ${def.label} (возврат ${fmt(refund)} ORE)`);
        render(); save();
        return;
      }

      if (selectedTool && BUILD_DEFS[selectedTool]) {
        if (existing) { $('gridHint').textContent = 'Ячейка занята.'; return; }
        const have = state.inv[selectedTool] || 0;
        if (have <= 0) {
          $('gridHint').textContent = 'Нет в наличии — купи механизм в списке слева.';
          return;
        }
        state.inv[selectedTool] = have - 1;
        state.cells[idx] = { type: selectedTool, level: 1 };
        logEvent(`Установлен: ${BUILD_DEFS[selectedTool].label}`);
        render(); save();
        return;
      }

      if (existing) {
        $('gridHint').textContent = `${BUILD_DEFS[existing.type].label} (ур. ${existing.level})`;
      }
    });

    $('indMinerBuy').addEventListener('click', () => {
      const price = indMinerCost(state);
      if (state.ore < price) return;
      state.ore -= price;
      state.indMinerLevel++;
      logEvent(`Промышленный шахтёр улучшен до ур. ${state.indMinerLevel}`);
      render(); save();
    });
  }

  const resetBtn = $('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!confirm('Сбросить весь прогресс? Это действие нельзя отменить.')) return;
      state = { ...initial, levels:{...initial.levels}, cells:{}, links:[], inv:{...initial.inv}, log:[] };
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

      if (stats.genRate > 0) {
        state.energy = Math.min(state.energyCap, state.energy + stats.genRate / 4);
      }
      if (!overloaded && state.energy > 0) {
        const oRate = factoryOreRateFrom(state);
        if (oRate > 0) {
          addEarnings(oRate * mult / 4);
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
              const t = state.cells[i].type;
              return t === 'factory' || t === 'transformer';
            });
            if (candidates.length) {
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              const def = BUILD_DEFS[state.cells[pick].type];
              delete state.cells[pick];
              state.links = state.links.filter(l => l.a !== pick && l.b !== pick);
              logEvent(`💥 Перегрузка! Взорван ${def.label}.`);
            }
          }
        }
      } else {
        overloadCheckAccum = 0;
      }
    }
    render();
  }, 250);

  setInterval(save, 5000);
  window.addEventListener('pagehide', save);

  render(); save();
})();
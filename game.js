(() => {
  const SAVE_KEY = 'number-miner-clicker-v1';

  /* ---------------- Chapter 1 data ---------------- */
  const upgrades = [
    { id:'pickaxe', name:'Улучшенная кирка', desc:'+1 руда за клик', icon:'⚒', base:25, growth:1.55, click:1 },
    { id:'miner', name:'Шахтёр', desc:'+1 руда в секунду', icon:'♟', base:75, growth:1.65, cps:1 },
    { id:'drill', name:'Буровая установка', desc:'+5 руды в секунду', icon:'▥', base:350, growth:1.72, cps:5 },
    { id:'excavator', name:'Экскаватор', desc:'+20 руды в секунду', icon:'▰', base:1500, growth:1.8, cps:20 }
  ];
  const oreTiers = [
    { name: 'Камень', color: '#777777', description: 'Обычная порода' },
    { name: 'Уголь', color: '#292929', description: 'Тёмный и хрупкий' },
    { name: 'Медь', color: '#a8663d', description: 'Первый ценный металл' },
    { name: 'Железо', color: '#777d83', description: 'Прочная руда' },
    { name: 'Олово', color: '#aeb5b7', description: 'Светлый металл' },
    { name: 'Серебро', color: '#c5cbd0', description: 'Благородный металл' },
    { name: 'Золото', color: '#b28a35', description: 'Редкая драгоценная руда' },
    { name: 'Никель', color: '#8d9993', description: 'Прочный сплав' },
    { name: 'Кобальт', color: '#526d91', description: 'Глубокая синяя жила' },
    { name: 'Титан', color: '#8c929a', description: 'Лёгкий и прочный' },
    { name: 'Палладий', color: '#b4aaa0', description: 'Редкий металл' },
    { name: 'Изумруд', color: '#3f8066', description: 'Зелёный кристалл' },
    { name: 'Рубин', color: '#9b454b', description: 'Красный кристалл' },
    { name: 'Алмаз', color: '#9bb9c2', description: 'Самоцвет высшей пробы' },
    { name: 'Платина', color: '#d0d0ce', description: 'Самая глубокая и ценная руда' }
  ];
  const FIRST_TIER_REQUIREMENT = 10000;

  /* ---------------- Chapter 2 data ---------------- */
  // Generators: 20k – 100k ORE, produce ENERGY/sec
  const generators = [
    { id:'gen1', name:'Паровой генератор',   desc:'+5 ENERGY / сек',  icon:'♨', cost:20000,  energy:5  },
    { id:'gen2', name:'Дизельный генератор', desc:'+15 ENERGY / сек', icon:'⛽', cost:45000,  energy:15 },
    { id:'gen3', name:'Турбина',             desc:'+40 ENERGY / сек', icon:'✺', cost:100000, energy:40 }
  ];
  // Factories: 100k – 1M ORE, consume ENERGY, produce ORE (base 100/s, ×2.5 scaling)
  const factories = [
    { id:'fac1', name:'Цех',      desc:'+100 ORE / сек (нужен провод)', icon:'▤', cost:100000, orePerSec:100, energyUse:5  },
    { id:'fac2', name:'Завод',    desc:'+250 ORE / сек (нужен провод)', icon:'▥', cost:250000, orePerSec:250, energyUse:12 },
    { id:'fac3', name:'Комбинат', desc:'+625 ORE / сек (нужен провод)', icon:'▦', cost:600000, orePerSec:625, energyUse:30 }
  ];
  const WIRE_COST = 10000;           // wires cost 10k ORE each, connect one factory
  const IND_MINER_BASE_COST = 20000; // ORE
  const IND_MINER_BASE_RATE = 2;     // ORE / sec per level
  const IND_MINER_GROWTH = 1.6;
  const CHAPTER2_UNLOCK_TIER = 4;    // unlock at depth level 5 (tierIndex === 4)

  /* ---------------- State ---------------- */
  const initial = {
    // Chapter 1
    ore:0, total:0, clickPower:1, depth:1, minedClicks:0,
    tierIndex:0, tierEarned:0,
    levels:{pickaxe:0,miner:0,drill:0,excavator:0},
    last:Date.now(),
    // Chapter 2
    energy:0,
    energyCap:500,
    genLevels:{gen1:0,gen2:0,gen3:0},
    facLevels:{fac1:0,fac2:0,fac3:0},
    wires:0,
    indMinerLevel:0,
    log:[]
  };

  let state = load();
  let combo = 1, lastClick = 0;

  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(n).toLocaleString('ru-RU');
  const cost = u => Math.floor(u.base * Math.pow(u.growth, state.levels[u.id]));
  const cps = () => upgrades.reduce((s,u) => s + (u.cps || 0) * state.levels[u.id], 0);
  const clickPower = () => 1 + state.levels.pickaxe;

  /* ---------------- Save / load ---------------- */
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (raw && raw.levels) {
        const s = {
          ...initial,
          ...raw,
          levels:{...initial.levels,...raw.levels},
          genLevels:{...initial.genLevels,...(raw.genLevels||{})},
          facLevels:{...initial.facLevels,...(raw.facLevels||{})},
          log: Array.isArray(raw.log) ? raw.log.slice(0,20) : []
        };
        if (raw.tierIndex == null) s.tierIndex = Math.min(14, Math.floor((raw.minedClicks || 0) / 100));
        if (raw.tierEarned == null) s.tierEarned = 0;
        if (raw.energy == null) s.energy = 0;
        if (raw.energyCap == null) s.energyCap = 500;
        if (raw.wires == null) s.wires = 0;
        if (raw.indMinerLevel == null) s.indMinerLevel = 0;

        const elapsed = Math.min(7 * 24 * 3600, Math.max(0, (Date.now() - (s.last || Date.now())) / 1000));
        // offline chapter 1
        const earned = cpsFrom(s) * elapsed;
        addEarningsTo(s, earned);
        // offline chapter 2 (only if unlocked)
        if (s.tierIndex >= CHAPTER2_UNLOCK_TIER) {
          const eEarned = energyPerSecFrom(s) * elapsed;
          const oEarned = factoryIncomeFrom(s) * elapsed + indMinerRateFrom(s) * elapsed;
          s.energy = Math.min(s.energyCap, s.energy + eEarned);
          addEarningsTo(s, oEarned);
        }
        s.last = Date.now();
        return s;
      }
    } catch(e) { console.warn('Save could not be loaded', e); }
    return {
      ...initial,
      levels:{...initial.levels},
      genLevels:{...initial.genLevels},
      facLevels:{...initial.facLevels},
      log:[]
    };
  }

  function save() {
    state.last = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  /* ---------------- Chapter 1 helpers ---------------- */
  function cpsFrom(s) {
    return (s.levels.miner||0) + 5*(s.levels.drill||0) + 20*(s.levels.excavator||0);
  }
  function requirementForTier(index) {
    if (index < 3) return FIRST_TIER_REQUIREMENT;
    return FIRST_TIER_REQUIREMENT * Math.pow(1.5, index - 2);
  }
  function addEarningsTo(target, amount) {
    if (!(amount > 0)) return;
    target.ore += amount;
    target.total += amount;
    let remaining = amount;
    while (target.tierIndex < oreTiers.length - 1 && remaining > 0) {
      const needed = requirementForTier(target.tierIndex) - target.tierEarned;
      const added = Math.min(remaining, needed);
      target.tierEarned += added;
      remaining -= added;
      if (target.tierEarned + 1e-9 >= requirementForTier(target.tierIndex)) {
        target.tierIndex++;
        target.tierEarned = 0;
      }
    }
    if (target.tierIndex >= oreTiers.length - 1)
      target.tierEarned = Math.min(target.tierEarned, requirementForTier(target.tierIndex));
  }
  function addEarnings(amount) { addEarningsTo(state, amount); }
  function currentTier() { return Math.min(oreTiers.length - 1, state.tierIndex || 0); }

  /* ---------------- Chapter 2 helpers ---------------- */
  function chapter2Unlocked() { return currentTier() >= CHAPTER2_UNLOCK_TIER; }
  function energyPerSecFrom(s) {
    return generators.reduce((sum,g)=> sum + g.energy * (s.genLevels[g.id]||0), 0);
  }
  function energyPerSec() { return energyPerSecFrom(state); }
  function energyUseFrom(s) {
    return factories.reduce((sum,f)=> sum + f.energyUse * (s.facLevels[f.id]||0), 0);
  }
  // effective factories = min(sum of factory levels, wires)
  function activeFactoryCount(s) {
    const owned = factories.reduce((sum,f)=> sum + (s.facLevels[f.id]||0), 0);
    return Math.min(owned, s.wires);
  }
  function factoryIncomeFrom(s) {
    // only factories covered by wires, and only if enough energy
    const owned = [];
    for (const f of factories) {
      for (let i=0;i<(s.facLevels[f.id]||0);i++) owned.push(f);
    }
    const active = owned.slice(0, s.wires);
    const eUse = active.reduce((sum,f)=> sum + f.energyUse, 0);
    if (energyPerSecFrom(s) < eUse) return 0; // not enough energy -> no income
    return active.reduce((sum,f)=> sum + f.orePerSec, 0);
  }
  function indMinerRateFrom(s) { return IND_MINER_BASE_RATE * (s.indMinerLevel||0); }
  function indMinerCost(s) {
    return Math.floor(IND_MINER_BASE_COST * Math.pow(IND_MINER_GROWTH, s.indMinerLevel||0));
  }
  function logEvent(text) {
    state.log.unshift({ t: Date.now(), text });
    state.log = state.log.slice(0, 20);
  }

  /* ---------------- Render ---------------- */
  function render() {
    // Chapter 1
    $('oreCount').textContent = fmt(state.ore);
    $('perClick').textContent = fmt(clickPower());
    $('perSecond').textContent = fmt(cps());

    const tierIndex = currentTier();
    const tier = oreTiers[tierIndex];
    const requirement = requirementForTier(tierIndex);
    const progress = tierIndex === oreTiers.length - 1
      ? 100
      : Math.min(100, (state.tierEarned / requirement) * 100);

    $('depth').textContent = String(tierIndex + 1).padStart(2,'0');
    $('oreName').textContent = tier.name;
    $('oreDescription').textContent = tier.description;
    $('tierProgress').textContent = tierIndex === oreTiers.length - 1
      ? 'MAX'
      : `${fmt(state.tierEarned)} / ${fmt(requirement)} ORE`;
    $('tierProgressBar').style.width = progress + '%';
    $('tierNumber').textContent = `${tierIndex + 1} / 15`;
    $('oreSvg').style.setProperty('--ore-color', tier.color);
    $('oreSvg').style.filter = `drop-shadow(0 18px 13px #0002) grayscale(${tierIndex === 0 ? 1 : 0})`;
    $('oreSvg').setAttribute('aria-label', tier.name);
    $('combo').textContent = 'x' + combo.toFixed(1);
    $('sessionNumber').textContent = String(state.depth).padStart(2,'0');

    const owned = Object.values(state.levels).reduce((a,b)=>a+b,0);
    $('upgradeCount').textContent = owned + ' УРОВНЕЙ';
    $('upgradeList').innerHTML = upgrades.map(u => {
      const price = cost(u), can = state.ore >= price, level = state.levels[u.id];
      return `<article class="upgrade">
        <div class="upgrade-icon">${u.icon}</div>
        <div><div class="upgrade-name">${u.name}</div><div class="upgrade-desc">${u.desc}</div><div class="upgrade-level">УРОВЕНЬ ${level}</div></div>
        <button class="buy-button" data-buy="${u.id}" ${can?'':'disabled'}>КУПИТЬ<span class="buy-price">${fmt(price)} ◈</span></button>
      </article>`;
    }).join('');

    // Chapter 2 visibility
    const unlocked = chapter2Unlocked();
    const chapter2 = $('chapter2');
    chapter2.hidden = !unlocked;
    if (!unlocked) return;

    renderChapter2();
  }

  function renderChapter2() {
    // Energy
    const eRate = energyPerSec();
    const eUse = energyUseFrom(state);
    $('energyCount').textContent = fmt(state.energy);
    $('energyPerSec').textContent = fmt(eRate);
    $('energyBar').style.width = Math.min(100, (state.energy / state.energyCap) * 100) + '%';
    $('factoryIncome').textContent = fmt(factoryIncomeFrom(state));
    $('indCount').textContent = `${activeFactoryCount(state)} / ${factories.reduce((s,f)=>s+(state.facLevels[f.id]||0),0)} АКТИВНО`;
    $('indMinerLevel').textContent = state.indMinerLevel;
    $('indMinerRate').textContent = fmt(indMinerRateFrom(state));
    const indCost = indMinerCost(state);
    $('indMinerPrice').textContent = fmt(indCost);
    $('indMinerBuy').disabled = state.ore < indCost;
    $('indMinerBuy').querySelector('.buy-price').textContent = fmt(indCost) + ' ◈';

    // Buildings list: generators + factories + wire
    const items = [];
    for (const g of generators) {
      items.push({
        id: g.id, type:'gen', icon:g.icon, name:g.name, desc:g.desc,
        level: state.genLevels[g.id]||0, price: g.cost, currency:'ORE'
      });
    }
    for (const f of factories) {
      items.push({
        id: f.id, type:'fac', icon:f.icon, name:f.name, desc:f.desc,
        level: state.facLevels[f.id]||0, price: f.cost, currency:'ORE'
      });
    }
    items.push({
      id:'wire', type:'wire', icon:'〰', name:'Провод', desc:'Соединяет один завод с сетью',
      level: state.wires, price: WIRE_COST, currency:'ORE'
    });

    $('indList').innerHTML = items.map(it => {
      const can = state.ore >= it.price;
      const badge = it.type === 'wire'
        ? `<div class="upgrade-level">ПРОВОДОВ: ${it.level}</div>`
        : `<div class="upgrade-level">УРОВЕНЬ ${it.level}</div>`;
      return `<article class="upgrade">
        <div class="upgrade-icon">${it.icon}</div>
        <div><div class="upgrade-name">${it.name}</div><div class="upgrade-desc">${it.desc}</div>${badge}</div>
        <button class="buy-button" data-ind="${it.id}" ${can?'':'disabled'}>КУПИТЬ<span class="buy-price">${fmt(it.price)} ◈</span></button>
      </article>`;
    }).join('');

    // Log
    $('indLog').innerHTML = state.log.length
      ? state.log.map(e => `<p class="ind-log-line">• ${e.text}</p>`).join('')
      : '<p class="ind-desc">События индустриализации появятся здесь.</p>';

    // Warn if not enough energy
    if (eUse > eRate) {
      $('energyBar').style.background = '#b33';
    } else {
      $('energyBar').style.background = '#171717';
    }
  }

  /* ---------------- Chapter 1 actions ---------------- */
  function spawnFloat(x,y,amount) {
    const layer = $('floatingLayer');
    const text = document.createElement('span');
    text.className = 'float-text'; text.textContent = '+' + fmt(amount);
    text.style.left = x + 'px'; text.style.top = y + 'px'; layer.append(text);
    for(let i=0;i<5;i++){
      const chip=document.createElement('i'); chip.className='float-chip';
      chip.style.left=x+'px'; chip.style.top=y+'px';
      chip.style.setProperty('--dx',(Math.random()*110-55)+'px');
      chip.style.setProperty('--dy',(Math.random()*-105-15)+'px');
      layer.append(chip); setTimeout(()=>chip.remove(),800);
    }
    setTimeout(()=>text.remove(),900);
  }

  function mine(event) {
    const now=Date.now();
    combo = now-lastClick < 650 ? Math.min(3, combo + .2) : 1;
    lastClick=now;
    const amount = clickPower() * combo;
    const tierBefore = currentTier();
    addEarnings(amount);
    state.minedClicks = (state.minedClicks || 0) + 1;
    const tierAfter = currentTier();
    const rect=$('mineStage').getBoundingClientRect();
    const x=(event.clientX || rect.left+rect.width/2)-rect.left;
    const y=(event.clientY || rect.top+rect.height/2)-rect.top;
    spawnFloat(x,y,amount);
    if (tierAfter > tierBefore) {
      const notice = document.createElement('div');
      notice.className = 'tier-unlock';
      notice.innerHTML = `<span>НОВАЯ РУДА</span><strong>${oreTiers[tierAfter].name}</strong>`;
      $('mineStage').append(notice);
      setTimeout(() => notice.remove(), 1900);
      if (tierAfter === CHAPTER2_UNLOCK_TIER) {
        logEvent('Открыта глава 2: Индустриализация');
      }
    }
    $('mineButton').animate([{transform:'scale(1)'},{transform:'scale(.92)'},{transform:'scale(1)'}],{duration:130});
    render();
  }

  $('mineButton').addEventListener('click',mine);

  $('upgradeList').addEventListener('click',e=>{
    const button=e.target.closest('[data-buy]'); if(!button)return;
    const u=upgrades.find(item=>item.id===button.dataset.buy), price=cost(u);
    if(state.ore<price)return;
    state.ore-=price; state.levels[u.id]++;
    render(); save();
  });

  $('resetBtn').addEventListener('click',()=>{
    if(!confirm('Сбросить весь прогресс? Это действие нельзя отменить.'))return;
    state={
      ...initial,
      levels:{...initial.levels},
      genLevels:{...initial.genLevels},
      facLevels:{...initial.facLevels},
      log:[]
    };
    combo=1; save(); render();
  });

  /* ---------------- Chapter 2 actions ---------------- */
  $('indList').addEventListener('click', e => {
    const btn = e.target.closest('[data-ind]'); if (!btn) return;
    const id = btn.dataset.ind;
    if (id === 'wire') {
      if (state.ore < WIRE_COST) return;
      state.ore -= WIRE_COST;
      state.wires++;
      logEvent('Проложен новый провод');
    } else {
      const g = generators.find(x => x.id === id);
      const f = factories.find(x => x.id === id);
      if (g) {
        if (state.ore < g.cost) return;
        state.ore -= g.cost;
        state.genLevels[g.id] = (state.genLevels[g.id]||0) + 1;
        state.energyCap += g.energy * 10;
        logEvent(`Построен: ${g.name}`);
      } else if (f) {
        if (state.ore < f.cost) return;
        state.ore -= f.cost;
        state.facLevels[f.id] = (state.facLevels[f.id]||0) + 1;
        logEvent(`Построен: ${f.name}`);
      }
    }
    render(); save();
  });

  $('indMinerBuy').addEventListener('click', () => {
    const price = indMinerCost(state);
    if (state.ore < price) return;
    state.ore -= price;
    state.indMinerLevel++;
    logEvent(`Промышленный шахтёр улучшен до ур. ${state.indMinerLevel}`);
    render(); save();
  });

  /* ---------------- Game loop ---------------- */
  setInterval(() => {
    // Chapter 1 idle
    const income = cps();
    if (income > 0) addEarnings(income / 4);

    // Chapter 2 idle
    if (chapter2Unlocked()) {
      const eRate = energyPerSec();
      const eUse = energyUseFrom(state);
      if (eRate > 0) {
        state.energy = Math.min(state.energyCap, state.energy + eRate / 4);
      }
      // factories only earn if energy is sufficient
      if (eRate >= eUse) {
        const oIncome = factoryIncomeFrom(state) / 4;
        if (oIncome > 0) addEarnings(oIncome);
      }
      // industrial miner always mines ORE (chapter 1 currency)
      const mIncome = indMinerRateFrom(state) / 4;
      if (mIncome > 0) addEarnings(mIncome);
    }

    render();
  }, 250);

  setInterval(save, 5000);
  window.addEventListener('pagehide', save);

  render(); save();
})();
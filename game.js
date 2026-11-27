(() => {
  const SAVE_KEY = 'number-miner-clicker-v1';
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
  const initial = { ore:0, total:0, clickPower:1, depth:1, minedClicks:0, tierIndex:0, tierEarned:0, levels:{pickaxe:0,miner:0,drill:0,excavator:0}, last:Date.now() };
  let state = load();
  let combo = 1, lastClick = 0;
  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(n).toLocaleString('ru-RU');
  const cost = u => Math.floor(u.base * Math.pow(u.growth, state.levels[u.id]));
  const cps = () => upgrades.reduce((s,u) => s + (u.cps || 0) * state.levels[u.id], 0);
  const clickPower = () => 1 + state.levels.pickaxe;
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (raw && raw.levels) {
        const s = {...initial, ...raw, levels:{...initial.levels,...raw.levels}};
        // Migration from the earlier click-based ore progression.
        if (raw.tierIndex == null) s.tierIndex = Math.min(14, Math.floor((raw.minedClicks || 0) / 100));
        if (raw.tierEarned == null) s.tierEarned = 0;
        const elapsed = Math.min(7 * 24 * 3600, Math.max(0, (Date.now() - (s.last || Date.now())) / 1000));
        const earned = cpsFrom(s) * elapsed;
        addEarningsTo(s, earned); s.last = Date.now();
        return s;
      }
    } catch(e) { console.warn('Save could not be loaded', e); }
    return {...initial, levels:{...initial.levels}};
  }
  function cpsFrom(s) { return (s.levels.miner||0) + 5*(s.levels.drill||0) + 20*(s.levels.excavator||0); }
  function save() { state.last = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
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
    if (target.tierIndex >= oreTiers.length - 1) target.tierEarned = Math.min(target.tierEarned, requirementForTier(target.tierIndex));
  }
  function addEarnings(amount) { addEarningsTo(state, amount); }
  function currentTier() { return Math.min(oreTiers.length - 1, state.tierIndex || 0); }
  function render() {
    $('oreCount').textContent = fmt(state.ore);
    $('perClick').textContent = fmt(clickPower());
    $('perSecond').textContent = fmt(cps());
    const tierIndex = currentTier();
    const tier = oreTiers[tierIndex];
    const requirement = requirementForTier(tierIndex);
    const progress = tierIndex === oreTiers.length - 1 ? 100 : Math.min(100, (state.tierEarned / requirement) * 100);
    $('depth').textContent = String(tierIndex + 1).padStart(2,'0');
    $('oreName').textContent = tier.name;
    $('oreDescription').textContent = tier.description;
    $('tierProgress').textContent = tierIndex === oreTiers.length - 1 ? 'MAX' : `${fmt(state.tierEarned)} / ${fmt(requirement)} ORE`;
    $('tierProgressBar').style.width = progress + '%';
    $('tierNumber').textContent = `${tierIndex + 1} / 15`;
    $('oreSvg').style.setProperty('--ore-color', tier.color);
    $('oreSvg').style.filter = `drop-shadow(0 18px 13px #0002) grayscale(${tierIndex === 0 ? 1 : 0})`;
    $('oreSvg').setAttribute('aria-label', tier.name);
    $('depth').textContent = String(tierIndex + 1).padStart(2,'0');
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
  }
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
    state={...initial,levels:{...initial.levels},last:Date.now()}; combo=1; save(); render();
  });
  setInterval(()=>{
    const income=cps();
    if(income>0){const earned=income/4;addEarnings(earned);render();}
  },250);
  setInterval(save,5000);
  window.addEventListener('pagehide',save);
  render(); save();
})();
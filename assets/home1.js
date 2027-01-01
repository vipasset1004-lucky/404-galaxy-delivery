
const HOME = (() => {
  const W = 1536, H = 1024, TAU2 = Math.PI * 2, ease = t => 1 - (1 - t) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const PAD = [[200, 478, 112, 47], [170, 696, 140, 66], [510, 480, 112, 47], [504, 696, 140, 66], [814, 480, 112, 47], [839, 696, 140, 66]], PORT = [1247, 597, 232, 126];
  const DECO = [['Street Lamp', 1500, .42], ['Solar Panel', 3000, .38], ['Rover', 8000, .36], ['Glass Garden', 2e4, .42], ['Company Flag', 5000, .38], ['Crystals', 6e4, .32], ['Flower Bed', 15e3, .32], ['Cargo Stack', 1e4, .36], ['Parasol', 1e5, .38], ['Antenna', 5e4, .4], ['Fountain', 6e5, .42], ['Telescope', 4e6, .48]];
  const LV = 10, shipCost = () => 15e2 * 3.55 ** S.shipLv, crewCost = k => 2e3 * 3.5 ** S.crewLv[k], decoCost = k => DECO[k][1] * (1 + .5 * S.deco.filter(d => d.k === k).length), DMAX = 40;
  const met = k => S.planet >= CREW[k].at || S.branch > 0 || S.ended, suitOf = i => [0, 1, 3, 2, 4][i];
  const growth = () => baseSum() + S.base[5] + Math.floor(S.shipLv / 2) + Math.floor((S.crewLv[0] + S.crewLv[1] + S.crewLv[2]) / 3) + Math.floor(S.deco.length / 2);
  const RANK = [[0, 'Empty Land'], [2, 'Groundbreak'], [6, 'Outpost'], [12, 'Moon Village'], [20, 'Space Port'], [30, 'Galaxy Hub'], [42, 'Legendary Base']], rank = n => RANK.filter(r => n >= r[0]).pop()[1];
  const SAY = [
    ['See the sunset? Oh right, there isn’t one here.', 'I just jumped over three craters!', 'I polished the ship. Praise me.', 'Let’s deliver to that ringed planet someday.'],
    ['One bolt left over. Where’s it from?', 'Love that factory hum.', 'Don’t touch. Wet paint.', 'I flattened this whole ground myself.'],
    ['I handle the base budget.', 'I added tteokbokki to the diner menu.', 'Quiet today. We need days like this.', 'The next blueprint is already done.']];
  const GUEST = ['This is a courier company? I thought it was a resort.', 'Take a picture of me!', 'I wish my planet had one of these.', 'Can I move in?', 'I smell coffee. Where’s the diner?', 'Five stars! Not my own stars, though.'], PICKSAY = ['Base cleaned. Bonus?', 'Oxygen: fine. Salary: low.', 'That lamp costs more than I do.', 'On patrol. All clear. Bored.'];

  let on = false, el, cv, c, vw = 0, vh = 0, fit = 1, dpr = 1, cam = {x: PORT[0], y: 560, z: 1.3}, to = null, t = 0, panelH = 0, tab = '', sel = null, place = null, shy = false;
  let people = [], dust = [], work = {}, land = 9, hits = [], bub = null, shipWork = 0, meteors = [], stars = null, slow = 0, res = 2;
  const IM = {}, im = n => IM[n] || (IM[n] = pic(n)), ok = i => i.complete && i.naturalWidth > 0, SH = new Map(), GL = new Map();
  const P = y => .74 + .46 * clamp((y - 340) / 600, 0, 1);
  const small = (i, w) => { const k = w / Math.max(i.naturalWidth, i.naturalHeight), n = document.createElement('canvas'); n.width = Math.max(1, i.naturalWidth * k); n.height = Math.max(1, i.naturalHeight * k); n.getContext('2d').drawImage(i, 0, 0, n.width, n.height); return n; };
  function shade(i){ let s = SH.get(i); if (s) return s; s = small(i, 110); const q = s.getContext('2d'); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#05060c'; q.fillRect(0, 0, s.width, s.height); SH.set(i, s); return s; }

  function glowMap(i){ let s = GL.get(i); if (s !== undefined) return s; s = small(i, 260); try { const q = s.getContext('2d'), d = q.getImageData(0, 0, s.width, s.height), a = d.data; for (let p = 0; p < a.length; p += 4){ const r = a[p], g = a[p + 1], b = a[p + 2], hi = Math.max(r, g, b), sat = (hi - Math.min(r, g, b)) / (hi + 1), warm = r > 165 && g > r * .54 && g < r * .92 && b < r * .5, cold = b > 190 && g > 160 && r < 150; a[p + 3] = a[p + 3] > 200 && (warm && sat > .5 || cold) ? 255 : 0; } q.putImageData(d, 0, 0); s = [s, small(Object.assign(s, {naturalWidth: s.width, naturalHeight: s.height}), 34)]; } catch (e){ console.warn('glow', e.message); s = null; } GL.set(i, s); return s; }
  const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }, nightOf = h => h < 5.5 || h > 20 ? 1 : h < 7 ? (7 - h) / 1.5 : h > 18 ? (h - 18) / 2 : 0;
  let dark = 0; const night = () => S.sky === 1 ? 0 : S.sky === 2 ? 1 : nightOf(hour());

  
  const stage = l => l < 3 ? 0 : l < 5 ? 1 : 2, statue = l => l < 3 ? 0 : l < 7 ? 1 : 2, bIm = (k, l = S.base[k]) => im(`f${k}_${k === 5 ? statue(l) : stage(l)}`), bSize = (k, l = S.base[k]) => (k % 2 ? .45 : .41) * (1 + .05 * ((l - 1) % 2)) * (k === 5 ? Math.min(1.25, 1 + .01 * l) : 1);
  const sStage = () => S.shipLv < 4 ? 0 : S.shipLv < 8 ? 1 : 2, sIm = () => im(`v${S.wear.ship}_${sStage()}`), sSize = () => .68 * (1 + .025 * (S.shipLv % 4));
  const foot = k => [PAD[k][0], PAD[k][1] + PAD[k][3] * .72];
  function free(x, y, r = 0){ if (x < 40 || x > W - 40 || y < 395 || y > 985) return false; for (const p of [...PAD, PORT]) if (((x - p[0]) / (p[2] + 14 + r)) ** 2 + ((y - p[1] - 4) / (p[3] + 12 + r)) ** 2 < 1) return false; return true; }
  function spot(nx, ny){ for (let n = 0; n < 60; n++){ const x = nx == null ? rnd(60, W - 60) : nx + rnd(-230, 230), y = ny == null ? rnd(410, 960) : ny + rnd(-130, 130); if (free(x, y, 6) && !S.deco.some(d => Math.hypot(d.x - x, (d.y - y) * 1.6) < 34)) return [x, y]; } return [670, 590]; }
  function crowd(){
    people = []; for (let k = 0; k < 3; k++) if (met(k)){ const [x, y] = k ? spot(670, 620) : spot(960, 640); people.push({kind: 'crew', k, x, y, to: null, wait: rnd(.5, 3), dir: 1, pose: 0, ph: rnd(0, 9)}); }
    const [px, py] = spot(930, 830); people.push({kind: 'bot', x: px, y: py, to: null, wait: 1, dir: 1, ph: 0});
    const n = Math.min(7, Math.floor(S.deco.length / 2) + Math.floor(baseSum() / 6)), a = [...Array(9).keys()].sort(() => Math.random() - .5); for (let i = 0; i < n; i++){ const [x, y] = spot(); people.push({kind: 'guest', k: a[i], x, y, to: null, wait: rnd(0, 4), dir: 1, ph: rnd(0, 9)}); }
  }

  const POUCH = 6e5, ready = k => (k === 5 ? people.some(p => p.kind === 'guest') : S.base[k] > 0) && Date.now() - (S.pouch[k] || 0) > POUCH, worth = k => Math.round(val(baseT() + 2) * 20 * mult() * (k === 5 ? 2 : S.base[k]) * (1 + .06 * S.shipLv));
  function collect(k, x, y){ const n = worth(k); S.pouch[k] = Date.now(); earn(n); sfx('cash'); const [sx, sy] = scr(x, y); coinRain(sx, sy, 9); note(`+${fmt(n)}`, x, y - 20); save(); head(); if (tab) panel(); }
  let notes = []; const note = (s, x, y) => notes.push({s, x, y, t: 0});

  
  function make(){
    el = document.createElement('div'); el.id = 'home'; el.hidden = true;
    el.innerHTML = `<canvas id="hC"></canvas><canvas id="hGl" hidden></canvas><div id="hTop"><button id="hBack">‹ Deliver</button><div id="hName"><b></b><span></span></div><div id="hCoin"><img src="assets/coin.webp" alt="coins"><b></b></div></div>
      <div id="hSide"><button id="hSky" aria-label="Day and night"></button><button id="hEye" aria-label="Hide buttons"><svg viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
      <div id="hTip"></div><div id="hPanel" hidden></div><div id="hNav">${[['b', 'f0_2', 'Build'], ['s', 'v0_2', 'Ship'], ['c', 'p0_0_0', 'Crew'], ['d', 'd3', 'Decor']].map(([k, i, n]) => `<button data-tab="${k}"><img src="${src(i)}" alt=""><span>${n}</span></button>`).join('')}</div>`;
    $('app').append(el); cv = el.querySelector('#hC'); c = cv.getContext('2d');
    const q = s => el.querySelector(s); q('#hBack').onclick = () => close(); q('#hEye').onclick = () => { shy = true; openTab(''); el.classList.add('shy'); tip('Tap anywhere to bring the buttons back.', 2.5); };
    q('#hSky').onclick = () => { S.sky = night() > .5 ? 1 : 2; save(); sky(); sfx('buy'); };
    q('#hNav').onclick = e => { const b = e.target.closest('[data-tab]'); if (b && !place) { sel = null; openTab(tab === b.dataset.tab ? '' : b.dataset.tab); } };
    q('#hPanel').onclick = click; hands(); new ResizeObserver(size).observe(el); try { film = lens(); } catch { film = null; }
  }
  const sky = () => { el.querySelector('#hSky').innerHTML = night() > .5 ? '<svg viewBox="0 0 24 24"><path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/></svg>' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M5.300 18.700L7 17M17 7l1.700-1.700"/></svg>'; };
  let tipT = 0; function tip(s, sec = 4){ const e = el.querySelector('#hTip'); e.textContent = s; e.classList.add('on'); tipT = sec; }
  const wants = () => ({b: BASE.some((_, k) => baseCan(k)), s: S.shipLv < LV && S.coins >= shipCost(), c: [0, 1, 2].some(k => met(k) && S.crewLv[k] < LV && S.coins >= crewCost(k)), d: false});
  function head(){ const n = growth(), [a, b] = el.querySelector('#hName').children; set(a, rank(n)); set(b, `Base Lv ${n}`); set(el.querySelector('#hCoin b'), fmt(S.coins)); const can = wants(); for (const x of el.querySelectorAll('#hNav button')){ x.classList.toggle('can', can[x.dataset.tab]); x.classList.toggle('on', x.dataset.tab === tab); } }
  function size(){ if (!on) return; vw = el.clientWidth; vh = el.clientHeight; dpr = Math.min(res, devicePixelRatio || 1); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); fit = Math.max(vh / H, vw / W); measure(); hold2(); }
  function measure(){ const p = el.querySelector('#hPanel'); panelH = p.hidden ? 84 : p.offsetHeight + 84; }

  
  const btn = (act, txt, dis, cls = '') => `<button class="buy ${cls}" data-a="${act}" ${dis ? 'disabled' : ''}>${txt}</button>`, dots = (l, m) => `<i class="dots">${Array.from({length: m}, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i>`, card = (act, i, n, s, cls = '') => `<button class="it ${cls}" data-a="${act}"><img src="${src(i)}" alt="">${n}<em>${s}</em></button>`;
  function openTab(k){ tab = k; panel(true); head(); }
  function panel(fresh2){
    const p = el.querySelector('#hPanel'), old = p.querySelector('.strip'), sx = old && !fresh2 ? old.scrollLeft : 0; let x = '';
    if (place) x = `<h3>${DECO[place.k][0]}</h3><p>${free(place.x, place.y) ? 'Drag to choose a spot.' : 'Can’t place it here. Try an open spot.'}</p><div class="two">${btn('no', 'Cancel', 0, 'alt2')}${btn('put', place.at == null ? `Place · ${fmt(decoCost(place.k))}` : 'Place here', !free(place.x, place.y))}</div>`;
    else if (tab === 'b'){
      if (sel == null) x = `<div class="strip">${[0, 1, 3, 2, 4, 5].map(k => { const l = S.base[k], lock = k === 5 && baseSum() < BALL; return card('b' + k, `f${k}_${k === 5 ? statue(l) : stage(l)}`, BASE[k].n, lock ? 'Locked' : k < 5 && l >= BMAX ? 'Done' : fmt(baseCost(k)), (baseCan(k) ? 'can' : '') + (l ? '' : ' no')); }).join('')}</div>`;
      else { const k = sel, b = BASE[k], l = S.base[k], lock = k === 5 && baseSum() < BALL, mx = k < 5 && l >= BMAX; x = `<h3>${b.n}${l ? ` <small>Lv ${l}</small>` : ''}${k < 5 ? dots(l, BMAX) : ''}</h3><p>${lock ? `Finish all other buildings to unlock. (${baseSum()}/${BALL})` : mx ? b.d(l) + ' · Maxed!' : (l ? b.d(l) + ' <b>→</b> ' : '') + b.d(l + 1)}</p>${btn('up', mx ? 'Done' : lock ? 'Locked' : `${l ? 'Upgrade' : 'Build'} · ${fmt(baseCost(k))}`, !baseCan(k))}`; }
    } else if (tab === 's'){ const l = S.shipLv, mx = l >= LV, [, L] = SKIN.ship; x = `<h3>${L[S.wear.ship][0]} <small>Lv ${l}</small>${dots(l, LV)}</h3><p>Delivery pay +${l * 6}%${mx ? ' · Maxed!' : ` <b>→</b> +${l * 6 + 6}%${l === 3 || l === 7 ? ' · <b>New look!</b>' : ''}`}</p>${btn('ship', mx ? 'Done' : `Upgrade · ${fmt(shipCost())}`, mx || S.coins < shipCost())}<div class="strip">${skins('ship', i => `v${i}_${sStage()}`)}</div>`; }
    else if (tab === 'c'){
      if (sel == null) x = `<div class="strip">${CREW.map((w, k) => met(k) ? card('c' + k, `p${suitOf(S.wear.suit)}_${k}_0`, w.n, `Lv ${S.crewLv[k]}`, S.crewLv[k] < LV && S.coins >= crewCost(k) ? 'can' : '') : card('x' + k, `p0_${k}_0`, '???', 'Not yet', 'no')).join('')}</div><h4>Outfits</h4><div class="strip">${skins('suit', i => `p${suitOf(i)}_0_0`)}</div><h4>Dress up Pick</h4><div class="strip">${skins('bot', i => 'r' + i)}</div>`;
      else { const k = sel, l = S.crewLv[k], mx = l >= LV; x = `<h3>${CREW[k].n} <small>Lv ${l}</small>${dots(l, LV)}</h3><p><b>${CREW[k].s}</b> cooldown -${l * 3}%${mx ? ' · Maxed!' : ` <b>→</b> -${l * 3 + 3}%`}</p>${btn('crew', mx ? 'Top crew' : `Train · ${fmt(crewCost(k))}`, mx || S.coins < crewCost(k))}`; }
    } else if (tab === 'd'){
      if (sel != null && S.deco[sel]) x = `<h3>${DECO[S.deco[sel].k][0]}</h3><p>Remove it to get half the price back.</p><div class="two">${btn('sell', 'Remove', 0, 'alt2')}${btn('move', 'Move')}</div>`;
      else x = `<h4>Buy and place anywhere <small>${S.deco.length}/${DMAX} · more decor, more guests</small></h4><div class="strip">${DECO.map(([n], k) => card('d' + k, 'd' + k, n, fmt(decoCost(k)), S.coins >= decoCost(k) && S.deco.length < DMAX ? 'can' : '')).join('')}</div>`; }
    p.hidden = !x; p.innerHTML = x ? `${x}<button class="shut" data-a="shut" aria-label="Close">✕</button>` : ''; if (sx) p.querySelector('.strip') && (p.querySelector('.strip').scrollLeft = sx); measure();
  }
  const skins = (k, i2) => SKIN[k][1].map(([n, cost], i) => { const own = !i || S.own[k + i]; return card(`w${k}-${i}`, i2(i), n, S.wear[k] === i ? 'In use' : own ? 'Wear' : fmt(cost), S.wear[k] === i ? 'use' : own ? 'own' : S.coins >= cost ? 'can' : ''); }).join('');
  function pay(n){ S.coins -= n; shown = S.coins; }
  function click(e){
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, n = +a.slice(1);
    if (a === 'shut'){ if (place) return stopPlace(); if (sel != null && tab !== 's'){ sel = null; return panel(true); } return openTab(''); }
    if (a === 'no') return stopPlace(); if (a === 'put') return put2(); if (a === 'up') return build2(sel);
    if (a === 'ship'){ if (S.shipLv >= LV || S.coins < shipCost()) return; pay(shipCost()); S.shipLv++; repay(1 + .06 * (S.shipLv - 1), 1 + .06 * S.shipLv); shipWork = 1.3; sfx('buy'); look(PORT[0], PORT[1] - 40, 1.35); done(`Ship level ${S.shipLv}!`); return; }
    if (a === 'crew'){ const k = sel; if (S.coins < crewCost(k) || S.crewLv[k] >= LV) return; pay(crewCost(k)); S.crewLv[k]++; const w = people.find(p => p.kind === 'crew' && p.k === k); if (w){ w.to = null; w.wait = 3; w.wave = 2.4; puff(w.x, w.y - 40, '#ffd34d', 22, 1); bubble(w, ['Learned a new trick!', 'Hm. Not bad.', 'Faster than ever.'][k]); } sfx('win'); done(); return; }
    if (a === 'sell'){ const d = S.deco[sel]; if (!d) return; const back = Math.round(DECO[d.k][1] * .5); S.deco.splice(sel, 1); earn(back); note('+' + fmt(back), d.x, d.y - 40); puff(d.x, d.y, '#b9b6b0', 14); sel = null; sfx('cash'); done(); return; }
    if (a === 'move'){ const d = S.deco[sel]; place = {k: d.k, x: d.x, y: d.y, at: sel}; return panel(true); }
    if (a[0] === 'w'){ const [k, i] = a.slice(1).split('-'), cost = SKIN[k][1][i][1], own = !+i || S.own[k + i]; if (!own && S.coins < cost) return short(cost); if (!own){ pay(cost); S.own[k + i] = 1; sfx('win'); cannon(40); } else sfx('buy'); S.wear[k] = +i; dress(); if (k === 'ship'){ land = .9; look(PORT[0], PORT[1] - 60, 1.15); } else for (const w of people) if (w.kind === (k === 'bot' ? 'bot' : 'crew')){ puff(w.x, w.y - 30, '#fff3d0', 12, 1); w.to = null; w.wait = 4; w.wave = 2; } done(); if (k !== 'ship'){ const w = people.find(p => p.kind === (k === 'bot' ? 'bot' : 'crew')); if (w) look(w.x, w.y - 30, 2); } return; }
    if (a[0] === 'b'){ sel = n; focusB(n); return panel(true); }
    if (a[0] === 'c'){ sel = n; const w = people.find(p => p.kind === 'crew' && p.k === n); if (w){ w.to = null; w.wait = 5; w.wave = 2; } panel(true); if (w) look(w.x, w.y - 30, 2.2); return; }
    if (a[0] === 'x') return tip(`You’ll meet them at ${PLANETS[CREW[n].at].n}.`);
    if (a[0] === 'd'){ if (S.deco.length >= DMAX) return tip('You can place up to 40 decorations.'); if (S.coins < decoCost(n)) return short(decoCost(n)); const [x, y] = nearFree(); place = {k: n, x, y}; panel(true); look(x, y - 20, 1.35); }
  }
  const short = n => { sfx('bad'); tip(`You need ${fmt(Math.ceil(n - S.coins))} more.`, 3); };
  function nearFree(){ const mx = cam.x, my = 830; for (let r = 0; r < 700; r += 22) for (let a = 0; a < 12; a++){ const x = mx + Math.cos(a / 12 * TAU2) * r, y = my + Math.sin(a / 12 * TAU2) * r * .6; if (free(x, y, 8) && !S.deco.some(d => Math.hypot(d.x - x, (d.y - y) * 1.5) < 50)) return [x, y]; } return [670, 590]; }
  function done(s){ save(); head(); panel(); if (s) tip(s, 2.5); }
  function stopPlace(){ place = null; sel = null; panel(true); }
  function put2(){ if (!place || !free(place.x, place.y)) return; const d = {k: place.k, x: Math.round(place.x), y: Math.round(place.y)}; if (place.at == null){ if (S.coins < decoCost(place.k)) return; pay(decoCost(place.k)); S.deco.push(d); } else S.deco[place.at] = d; puff(d.x, d.y, '#b9b6b0', 18); sfx('thud'); sfx('buy'); const guests = Math.min(7, Math.floor(S.deco.length / 2) + Math.floor(baseSum() / 6)), now = people.filter(p => p.kind === 'guest').length; if (place.at == null && guests > now){ const have = people.map(p => p.kind === 'guest' ? p.k : -1), k = [...Array(9).keys()].find(i => !have.includes(i)), q = {kind: 'guest', k, x: PORT[0] - 250, y: PORT[1] + 70, to: [d.x + 40, d.y + 20], wait: 0, dir: -1, ph: 0}; people.push(q); tip('Word got around. A guest has arrived!', 3); } place = null; sel = null; done(); panel(true); }
  const repay = (was, now2) => { for (const o of S.orders) o.pay = Math.round(o.pay * now2 / was); };
  function build2(k){
    if (!baseCan(k) || work[k]) return; const was = baseSum(), old = S.base[k]; pay(baseCost(k)); S.base[k]++; if (k === 0) repay(1 + .2 * old, 1 + .2 * S.base[0]); if (!S.pouch[k]) S.pouch[k] = Date.now() - POUCH + 6e4;
    work[k] = {t: 0, old}; sfx('buy'); focusB(k); done(); if (k < 5 && was + 1 === BALL) later(2.4, baseDone);
  }
  function focusB(k){ const [x, y] = foot(k); look(x, y - (k % 2 ? 90 : 105), 1.45); }

  
  function look(x, y, z){ to = {x, y: y + (panelH - 84) / 2 / (fit * z), z}; }
  function hold2(){ const s = fit * cam.z, hw = vw / 2 / s, hh = vh / 2 / s; cam.x = hw * 2 > W ? W / 2 : clamp(cam.x, hw, W - hw); cam.y = clamp(cam.y, hh, Math.max(hh, H - hh + Math.max(0, panelH - 84) / s)); }
  const scr = (x, y) => [(x - cam.x) * fit * cam.z + vw / 2, (y - cam.y) * fit * cam.z + vh / 2], wor = (x, y) => [(x - vw / 2) / (fit * cam.z) + cam.x, (y - vh / 2) / (fit * cam.z) + cam.y];
  function hands(){
    const pt = new Map(); let moved = 0, gap = 0, vx = 0, vy = 0, carry = false; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch {} const p = at(e); pt.set(e.pointerId, p); if (pt.size === 1){ moved = 0; vx = vy = 0; fling = null; if (place){ const [x, y] = wor(...p); carry = Math.hypot(x - place.x, y - place.y + 20) < 75 / cam.z + 20; } } gap = 0; };
    cv.onpointermove = e => { const o = pt.get(e.pointerId); if (!o) return; const p = at(e); pt.set(e.pointerId, p); const dx = p[0] - o[0], dy = p[1] - o[1], s = fit * cam.z;
      if (pt.size > 1){ const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; return; }
      moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; to = null; if (place && carry){ const was = free(place.x, place.y); place.x = clamp(place.x + dx / s, 20, W - 20); place.y = clamp(place.y + dy / s, 360, 1000); if (was !== free(place.x, place.y)) panel(); return; }
      cam.x -= dx / s; cam.y -= dy / s; vx = -dx / s; vy = -dy / s; hold2(); };
    const up = e => { const p = pt.get(e.pointerId); pt.delete(e.pointerId); gap = 0; if (!p || pt.size) return; if (e.type === 'pointerup' && moved < 7) tap(...p); else if (!carry && moved < 99) fling = [vx, vy]; carry = false; }; cv.onpointerup = up; cv.onpointercancel = up;
    cv.onwheel = e => { e.preventDefault(); const p = at(e); to = null; zoom(Math.exp(-e.deltaY * .0015), ...p); };
  }
  let fling = null; function zoom(k, x, y){ const a = wor(x, y); cam.z = clamp(cam.z * k, 1, 2.6); const b = wor(x, y); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; hold2(); }
  function tap(x, y){
    if (shy){ shy = false; el.classList.remove('shy'); return; } if (place){ const [a, b] = wor(x, y); place.x = clamp(a, 20, W - 20); place.y = clamp(b, 360, 1000); return panel(); }
    for (let i = hits.length - 1; i >= 0; i--){ const q = hits[i]; if (x < q[0] || x > q[2] || y < q[1] || y > q[3]) continue; return q[4](); } if (tab) openTab('');
  }
  function bubble(w, s){ bub = {w, s, t: 3.4}; }
  function hail(w){
    w.to = null; w.wait = 4; if (w.kind === 'crew'){ w.wave = 1.8; let s = pickOf(SAY[w.k]); if (S.hi.d !== today()) S.hi = {d: today(), n: [0, 0, 0]}; if (!S.hi.n[w.k]){ S.hi.n[w.k] = 1; S.star++; note('+1 star', w.x, w.y - 70); s = ['There you are! I’ve been waiting!', 'You’re late. The coffee’s cold.', 'Welcome back. Let’s have a good day.'][w.k]; sfx('win'); save(); } else sfx('drop'); bubble(w, s); tab = 'c'; sel = w.k; panel(true); head(); look(w.x, w.y - 20, Math.max(1.7, cam.z)); }
    else { sfx('drop'); bubble(w, pickOf(w.kind === 'bot' ? PICKSAY : GUEST)); w.hop = .5; }
  }

  
  function puff(x, y, col, n, add){ for (let i = 0; i < n; i++){ const a = rnd(0, TAU2), v = rnd(20, 90); dust.push({x: x + rnd(-14, 14), y: y + rnd(-5, 5), vx: Math.cos(a) * v, vy: Math.sin(a) * v * (add ? 1 : .4) - (add ? 30 : 12), r: add ? rnd(1.2, 2.6) : rnd(7, 20), t: 0, d: add ? rnd(.5, 1.1) : rnd(.7, 1.7), col, add}); } if (dust.length > 260) dust.splice(0, dust.length - 260); }
  function step(dt){
    t += dt; dark += (night() - dark) * Math.min(1, dt * 2.5); if ((tipT -= dt) < 0) el.querySelector('#hTip').classList.remove('on');
    if (to){ const k = 1 - Math.exp(-dt * 4.2); cam.x += (to.x - cam.x) * k; cam.y += (to.y - cam.y) * k; cam.z += (to.z - cam.z) * k; hold2(); if (Math.abs(to.z - cam.z) < .004 && Math.hypot(to.x - cam.x, to.y - cam.y) < .6) to = null; } else if (fling){ cam.x += fling[0]; cam.y += fling[1]; fling[0] *= .92; fling[1] *= .92; hold2(); if (Math.abs(fling[0]) + Math.abs(fling[1]) < .15) fling = null; }
    const was = land; land += dt; if (was < 2.5 && land > .9 && !RM && Math.random() < dt * 46) puff(PORT[0] + rnd(-130, 130), PORT[1] + 60 + rnd(-20, 30), '#aaa69e', 1); if (was < 2.5 && land >= 2.5){ sfx('thud'); puff(PORT[0], PORT[1] + 62, '#b9b6b0', 30); }
    for (const k in work){ const w = work[k], a = w.t; w.t += dt; const [x, y] = foot(k); if (w.t < 1.15){ if (Math.random() < dt * 40) puff(x + rnd(-70, 70), y - rnd(0, 120), pickOf(['#ffd98a', '#bfe9ff', '#ff9d3c']), 3, 1); if (Math.random() < dt * 14) puff(x + rnd(-80, 80), y, '#b9b6b0', 1); } if (a < 1.15 && w.t >= 1.15){ sfx('thud'); sfx('win'); puff(x, y, '#c4c0b8', 34); puff(x, y - 60, '#ffe2a0', 40, 1); } if (w.t > 2) delete work[k]; }
    if (shipWork > 0){ const a = shipWork; shipWork -= dt; if (shipWork > .2 && Math.random() < dt * 40) puff(PORT[0] + rnd(-120, 120), PORT[1] - rnd(0, 110), pickOf(['#ffd98a', '#bfe9ff', '#ff9d3c']), 3, 1); if (a > .2 && shipWork <= .2){ sfx('win'); puff(PORT[0], PORT[1] - 40, '#ffe2a0', 46, 1); } }
    dust = dust.filter(d => (d.t += dt) < d.d); for (const d of dust){ d.x += d.vx * dt; d.y += d.vy * dt; if (d.add) d.vy += 60 * dt; else { d.vx *= 1 - dt * 1.6; d.vy *= 1 - dt * 1.6; } }
    for (const w of people){
      w.ph += dt; w.wave = Math.max(0, (w.wave || 0) - dt); w.hop = Math.max(0, (w.hop || 0) - dt); if (w.to){ const dx = w.to[0] - w.x, dy = w.to[1] - w.y, d = Math.hypot(dx, dy), v = (w.kind === 'bot' ? 46 : w.kind === 'guest' ? 26 : 34) * dt; if (d < 4){ w.to = null; w.wait = rnd(2, 7); if (w.kind === 'crew' && Math.random() < .25) w.wave = 1.6; continue; }
        let x = w.x + dx / d * v, y = w.y + dy / d * v * .8; if (!free(x, y) && free(w.x, w.y)){ const s = w.side || (w.side = Math.random() < .5 ? 1 : -1); let hit = true; for (const a of [.6, 1.1, 1.6, 2.1]){ const q = Math.atan2(dy, dx) + a * s, u = w.x + Math.cos(q) * v, z = w.y + Math.sin(q) * v * .8; if (free(u, z)){ x = u; y = z; hit = false; break; } } if (hit || (w.stuck = (w.stuck || 0) + dt) > 9){ w.to = null; w.wait = 1; w.stuck = 0; continue; } } else w.side = 0;
        if (Math.abs(x - w.x) > .01) w.dir = x > w.x ? 1 : -1; w.x = x; w.y = y; }
      else if ((w.wait -= dt) < 0) w.to = Math.random() < .7 ? spot(w.x, w.y) : spot();
    }
    if (bub && (bub.t -= dt) < 0) bub = null; notes = notes.filter(n => (n.t += dt) < 1.5); if (!RM && Math.random() < dt * .16) meteors.push({x: rnd(.1, 1), y: rnd(0, .18), t: 0}); meteors = meteors.filter(m => (m.t += dt) < .8);
  }

  

  function stand(i, x, y, k, o = {}){
    if (!ok(i)) return null; const w = i.naturalWidth * k, hh = i.naturalHeight * k, lift = o.lift || 0, sy = o.sy || 1;
    if (!o.ghost){ const s = shade(i); c.save(); c.globalAlpha = (o.sa ?? .5) * (1 - dark * .55) * (1 - Math.min(.7, lift / 420)); c.transform(o.flip ? -1 : 1, 0, -.52, -.2, x + lift * .55, y - (o.in || 0) + lift * .2); c.drawImage(s, -w / 2, -hh, w, hh); c.restore(); }
    c.save(); c.translate(x, y - lift); c.scale(o.flip ? -1 : 1, sy); if (o.a != null) c.globalAlpha = o.a; c.drawImage(i, -w / 2, -hh, w, hh); c.restore(); return [x - w / 2, y - lift - hh, x + w / 2, y - lift];
  }
  const lit = []; function shine(i, x, y, k, pow = 1, flip){ if (ok(i)) lit.push([i, x, y, k, pow, flip]); }
  const hit = (b, f, pad = 0) => { if (!b) return; const a = scr(b[0], b[1]), d = scr(b[2], b[3]); hits.push([a[0] - pad, a[1] - pad, d[0] + pad, d[1] + pad, f]); };
  function spark(x, y, r, col, a){ const q = glow(col); if (!q) return; c.globalAlpha = a; c.drawImage(q, x - r, y - r, r * 2, r * 2); }
  function draw(){
    const s = fit * cam.z, sk = im('sky'), ld = im('land'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = '#04050b'; c.fillRect(0, 0, vw, vh);
    if (ok(sk)){ const z = .44 + .05 * cam.z, sw = Math.max(1536 * z * vh / 1024 * 1.25, vw * 1.15), sh = sw / 1.5, px = (cam.x / W - .5) * (sw - vw) * .62 + (sw - vw) * .74; c.drawImage(sk, -px, -sh * .03 - (cam.y - 512) * s * .25 - 12, sw, sh); }
    for (let i = 0; i < 16; i++){ const x = (i * 97.3 % 100) / 100 * vw, y = (i * 41.7 % 30) / 100 * vh; c.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * (.5 + i % 4 * .25) + i * 2)); c.fillStyle = '#eaf2ff'; c.fillRect(x, y, 1.3, 1.3); }
    for (const m of meteors){ const x = m.x * vw - m.t * 190, y = m.y * vh + m.t * 80; c.globalAlpha = Math.sin(m.t / .8 * Math.PI) * .9; const q = c.createLinearGradient(x, y, x + 60, y - 25); q.addColorStop(0, '#fff'); q.addColorStop(1, '#9cc8ff00'); c.strokeStyle = q; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60, y - 25); c.stroke(); }
    c.globalAlpha = 1; c.setTransform(dpr * s, 0, 0, dpr * s, dpr * (vw / 2 - cam.x * s), dpr * (vh / 2 - cam.y * s)); if (ok(ld)) c.drawImage(ld, 0, 0, W, H); hits = []; lit.length = 0; const L = [];

    for (let k = 0; k < 6; k++){ const l = S.base[k], [x, y] = foot(k), w = work[k], lock = k === 5 && baseSum() < BALL, go = () => { tab = 'b'; sel = k; sfx('drop'); panel(true); head(); focusB(k); };
      if (!l || w && !w.old && w.t < 1.15){ L.push([y - 30, () => { const i = bIm(k, 1); if (!ok(i)) return; const z = bSize(k, 1), on2 = tab === 'b' && sel === k; if (w || on2 || baseCan(k)){ c.save(); const q = w ? Math.min(1, w.t / 1.15) : 1, ww = i.naturalWidth * z, hh = i.naturalHeight * z; c.globalAlpha = w ? 1 : .34 + .1 * Math.sin(t * 2.6); if (w){ c.beginPath(); c.rect(x - ww, y - hh * q, ww * 2, hh * q + 4); c.clip(); c.drawImage(i, x - ww / 2, y - hh, ww, hh); } else c.drawImage(holo(i), x - ww / 2, y - hh, ww, hh); c.restore(); } hit([x - 95, y - 130, x + 95, y + 14], go); sign(x, y - PAD[k][3] * .72 - 4, lock ? 'Locked' : BASE[k].n, baseCan(k)); }]); continue; }
      L.push([y, () => { const ol = w && w.t < 1.15 ? w.old : l, i = bIm(k, ol), z = bSize(k, ol), pop = w && w.t >= 1.15 ? 1 + .07 * Math.exp(-(w.t - 1.15) * 7) * Math.cos((w.t - 1.15) * 16) : 1, b = stand(i, x, y, z * pop, {in: 10, sa: .55}); shine(i, x, y, z * pop, k === 5 ? .3 : 1); hit(b && [b[0], b[1], b[2], b[3]], go, -4); if (ready(k) && b) bags.push([k, x, b[1] - 8]); }]); }

    { const q = clamp(land / 2.5, 0, 1), lift = RM ? 0 : (1 - ease(q)) * 430 + (q < 1 ? Math.sin(t * 7) * 2 : 0), i = sIm(), x = PORT[0], y = PORT[1] + 74, z = sSize(); L.push([y, () => { if (ok(i)){ const ww = i.naturalWidth * z, hh = i.naturalHeight * z; c.save(); c.beginPath(); c.ellipse(PORT[0], PORT[1] - 8, 208, 104, 0, 0, TAU2); c.clip(); c.globalAlpha = .2 * (1 - Math.min(1, lift / 300)); c.translate(x, y - 14 + lift * .5); c.scale(1, -.5); c.drawImage(i, -ww / 2, -hh, ww, hh); c.restore(); } const b = stand(i, x, y, z, {lift, in: 16, sa: .5}); shine(i, x, y - lift, z); if (q < 1 && b){ c.save(); c.globalCompositeOperation = 'lighter'; for (const dx of [-75, 5, 80]) for (let j = 0; j < 4; j++) spark(x + dx, y - lift + 2 + j * 17, 26 - j * 4 + Math.sin(t * 40 + j) * 4, '#7cc7ff', .6 - j * .12); c.restore(); } hit(b, () => { tab = 's'; sel = null; sfx('drop'); panel(true); head(); look(PORT[0], PORT[1] - 40, 1.3); }, -12); }]); }
    S.deco.forEach((d, n) => { if (place?.at === n) return; const i = im('d' + d.k), z = DECO[d.k][2] * P(d.y); L.push([d.y, () => { const b = stand(i, d.x, d.y, z, {in: 5, sa: .5}); if (d.k !== 8 && d.k !== 4) shine(i, d.x, d.y, z, d.k === 6 ? .5 : 1.1); if (d.k === 0) pools.push([d.x, d.y]); hit(b, () => { tab = 'd'; sel = n; sfx('drop'); panel(true); head(); look(d.x, d.y - 30, 1.6); }, 2); }]); });
    for (const w of people){ const k = P(w.y); L.push([w.y, () => { let b; const br = 1 + Math.sin(w.ph * 2.2) * .008, hop = w.hop ? Math.sin(w.hop / .5 * Math.PI) * 12 : 0;
      if (w.kind === 'crew'){ const go = !!w.to, j = w.wave > 0 && !go ? 3 : go ? 1 + (w.ph * 3.4 | 0) % 2 : 0, base2 = `p${suitOf(S.wear.suit)}_${w.k}_`; im(base2 + 1); im(base2 + 2); im(base2 + 3); b = stand(ok(im(base2 + j)) ? im(base2 + j) : im(base2 + 0), w.x, w.y, .35 * k, {flip: go && w.dir < 0, sy: br, lift: go ? Math.abs(Math.sin(w.ph * 10.7)) * 1.6 : 0, in: 2}); }
      else if (w.kind === 'bot'){ b = stand(im('r' + S.wear.bot), w.x, w.y, .25 * k, {lift: 13 + Math.sin(w.ph * 2.4) * 4 + hop, in: 1, flip: w.dir < 0}); c.save(); c.globalCompositeOperation = 'lighter'; spark(w.x, w.y - 8, 17 * k, '#7cc7ff', .4); c.restore(); }
      else { b = stand(im('al' + w.k), w.x, w.y, .3 * k, {flip: w.dir < 0, sy: br, lift: (w.to ? Math.abs(Math.sin(w.ph * 6)) * 5 : 0) + hop + (w.k === 4 ? 10 + Math.sin(w.ph * 2) * 4 : 0), in: 2}); }
      if (b){ hit(b, () => hail(w), 7); w.top = b[1]; } }]); }
    if (ready(5)){ const w = people.find(p => p.kind === 'guest'); if (w) L.push([w.y + .1, () => bags.push([5, w.x, (w.top || w.y - 60) - 4])]); }
    pools.length = 0; L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
    for (const d of dust) if (!d.add){ const q = d.t / d.d; c.globalAlpha = (1 - q) * .32; const r = d.r * (1 + q * 1.6), g2 = soft(); c.drawImage(g2, d.x - r, d.y - r * .7, r * 2, r * 1.4); } c.globalAlpha = 1;

    if (dark > .01){ c.save(); c.globalCompositeOperation = 'multiply'; const v = dark, m = a => Math.round(255 + (a - 255) * v); const q = c.createLinearGradient(0, 275, 0, 350); q.addColorStop(0, '#fff'); q.addColorStop(1, `rgb(${m(88)},${m(102)},${m(162)})`); c.fillStyle = q; c.fillRect(0, 275, W, H + 400); c.restore(); }
    c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y] of pools){ c.save(); c.translate(x, y); c.scale(1, .42); c.globalAlpha = .08 + dark * .5; c.drawImage(warm(), -120, -120, 240, 240); c.restore(); }
    for (const [i, x, y, k, pow, flip] of lit){ const q = glowMap(i); if (!q) continue; const w = i.naturalWidth * k, hh = i.naturalHeight * k; const a = Math.min(1, pow * (.92 + .08 * Math.sin(t * 2 + x))); if (dark > .05){ c.globalAlpha = a * dark; c.drawImage(q[0], x - w / 2, y - hh, w, hh); c.globalAlpha = a * dark * .6; c.drawImage(q[1], x - w / 2 - 14, y - hh - 14, w + 28, hh + 28); } c.globalAlpha = a * (.18 + dark * .8); c.drawImage(q[1], x - w / 2 - 5, y - hh - 5, w + 10, hh + 10); }
    for (const d of dust) if (d.add) spark(d.x, d.y, d.r * 3, d.col, (1 - d.t / d.d) * .95);
    for (const k in work){ const w = work[k], q = w.t - 1.15; if (q > 0 && q < .5){ const [x, y] = foot(k); spark(x, y - 80, 130 + q * 260, '#ffe2a0', (1 - q / .5) * .8); } } if (shipWork > 0 && shipWork < .2) spark(PORT[0], PORT[1] - 40, 220, '#ffe2a0', shipWork * 4); c.restore(); c.globalAlpha = 1;
    for (const q of bags) pouch(...q); bags.length = 0;
    if (place){ const good = free(place.x, place.y), i = im('d' + place.k), z = DECO[place.k][2] * P(place.y); c.save(); c.translate(place.x, place.y); c.scale(1, .45); c.strokeStyle = good ? '#5dffb0' : '#ff5a5a'; c.fillStyle = good ? '#5dffb033' : '#ff5a5a33'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 46 + Math.sin(t * 5) * 2, 0, TAU2); c.fill(); c.stroke(); c.restore(); stand(i, place.x, place.y, z, {lift: 8 + Math.sin(t * 5) * 2, a: good ? 1 : .6}); }

    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; for (const n of signs) tagOf(...n); signs.length = 0; for (const n of notes){ const [x, y] = scr(n.x, n.y); c.globalAlpha = Math.min(1, (1.5 - n.t) * 2); c.font = '400 20px "Bagel Fat One",sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1a1030'; c.fillStyle = '#ffd34d'; c.strokeText(n.s, x, y - n.t * 34); c.fillText(n.s, x, y - n.t * 34); } c.globalAlpha = 1;
    if (bub && !shy){ const [x0, y0] = scr(bub.w.x, (bub.w.top || bub.w.y - 60) - 6); c.font = '700 14px "Noto Sans KR","Malgun Gothic",sans-serif'; const w = c.measureText(bub.s).width + 26, x = clamp(x0, w / 2 + 8, vw - w / 2 - 8), y = Math.max(132, y0 - 24), a = Math.min(1, bub.t * 4, (3.4 - bub.t) * 8); c.globalAlpha = a; c.fillStyle = '#fffffff5'; c.beginPath(); rr(x - w / 2, y - 17, w, 34, 15); c.moveTo(x0 - 7, y + 16); c.lineTo(x0, y + 25); c.lineTo(x0 + 7, y + 16); c.fill(); c.fillStyle = '#28265c'; c.fillText(bub.s, x, y + 1); c.globalAlpha = 1; }
    const v = c.createRadialGradient(vw / 2, vh * .46, vh * .34, vw / 2, vh * .5, vh * .78); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#02030aa0'); c.fillStyle = v; c.fillRect(0, 0, vw, vh);
  }
  const pools = [], signs = [], bags = []; const sign = (x, y, s, can) => { if (!shy) signs.push([x, y, s, can]); };
  function rr(x, y, w, h2, r){ c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h2, r); c.arcTo(x + w, y + h2, x, y + h2, r); c.arcTo(x, y + h2, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function tagOf(x, y, s, can){ const [a, b] = scr(x, y); c.font = '700 13px "Noto Sans KR","Malgun Gothic",sans-serif'; const txt = can ? '＋ ' + s : s, w = c.measureText(txt).width + 20; c.fillStyle = can ? '#ff8a1ff2' : '#0b0e1cb8'; c.beginPath(); rr(a - w / 2, b - 13, w, 26, 13); c.fill(); c.fillStyle = '#fff'; c.fillText(txt, a, b + 1); }
  function pouch(k, x, y){ if (shy) return; const q = y + Math.sin(t * 3 + k) * 3, r = 15 / cam.z ** .6 * 1.15; spark(x, q - r, r * 2.4, '#ffd34d', .55); c.globalAlpha = 1; c.fillStyle = '#fffffff0'; c.beginPath(); c.arc(x, q - r, r * 1.2, 0, TAU2); c.fill(); if (COIN.naturalWidth) c.drawImage(COIN, x - r, q - r * 2, r * 2, r * 2); hit([x - r * 1.3, q - r * 2.3, x + r * 1.3, q + r * .3], () => collect(k, x, q - r), 9); }
  const HO = new Map(); function holo(i){ let s = HO.get(i); if (s) return s; s = small(i, 300); const q = s.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#39c8ffb0'; q.fillRect(0, 0, s.width, s.height); q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#0009'; for (let y = 0; y < s.height; y += 5) q.fillRect(0, y, s.width, 2); HO.set(i, s); return s; }
  let softC; function soft(){ if (softC) return softC; softC = document.createElement('canvas'); softC.width = softC.height = 64; const q = softC.getContext('2d'), a = q.createRadialGradient(32, 32, 2, 32, 32, 32); a.addColorStop(0, '#c9c5bd'); a.addColorStop(1, '#c9c5bd00'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); return softC; }

  let warmC; function warm(){ if (warmC) return warmC; warmC = document.createElement('canvas'); warmC.width = warmC.height = 128; const q = warmC.getContext('2d'), a = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) a.addColorStop(i / 8, `rgba(255,176,84,${((1 - i / 8) ** 2.2).toFixed(3)})`); q.fillStyle = a; q.fillRect(0, 0, 128, 128); return warmC; }

  
  let film = null; function lens(){
    const v = el.querySelector('#hGl'), gl = v.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'}); if (!gl) return null;
    const sh = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : (console.warn('HOME GL', gl.getShaderInfoLog(o)), null); };
    const a = sh(gl.VERTEX_SHADER, `#version 300 es
out vec2 u; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; u = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`), b = sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D T; uniform float t, n, lod, hz; uniform vec2 sun;
vec3 L(vec2 p, float l){ return textureLod(T, p, l + lod).rgb; } float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); } vec3 hot(vec3 c, float k){ return c * smoothstep(k, k + .35, max(c.r, max(c.g, c.b))); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
void main(){
  float df = smoothstep(.74, 1., u.y) * 1.7; vec3 c = df > .05 ? L(u, df) : texture(T, u).rgb;
  vec3 e = L(u, 1.5); c += (c - e) * .16 * (1. - min(1., df));
  float k = mix(.62, .4, n); vec3 bl = hot(L(u, 2.5), k) * .3 + hot(L(u, 4.), k * .8) * .34 + hot(L(u, 5.5), k * .6) * .42; c += bl * mix(.16, 1., n);
  vec2 d = (sun - u) / 14.; vec3 ray = vec3(0.); float w = 1.; vec2 p = u + d * h(u * 900. + t) ; for (int i = 0; i < 12; i++){ p += d * .8; ray += vec3(lum(hot(L(p, 3.5), .5))) * w; w *= .9; } float be = .5 + .5 * sin(atan(u.y - sun.y, u.x - sun.x) * 26. + sin(t * .12) * 2.); be *= .55 + .45 * sin(atan(u.y - sun.y, u.x - sun.x) * 11. - t * .05);
  float dist = length((u - sun) * vec2(.7, 1.)), fall = exp(-dist * 2.1); c += mix(vec3(1., .86, .66), vec3(.45, .6, 1.), n) * (ray * .012 + max(be, 0.) * fall * .15 * smoothstep(hz - .06, hz + .12, u.y) + fall * .04) * mix(1., .55, n);
  float y = lum(c); c = mix(vec3(y), c, 1.14); vec3 sd = mix(vec3(.93, .98, 1.1), vec3(.96, .99, 1.06), n), li = vec3(1.05, .995, .94); c *= mix(sd, li, smoothstep(.12, .72, y)); float mx = max(c.r, max(c.g, c.b)); c /= 1. + max(0., mx - .8) * .75; c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), .32);
  c += (h(u * 731. + fract(t)) - .5) * .028; o = vec4(c, 1.); }`); if (!a || !b) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    const U = {}; for (const k of ['t', 'n', 'lod', 'hz', 'sun']) U[k] = gl.getUniformLocation(pr, k); v.hidden = false; v.addEventListener('webglcontextlost', e => { e.preventDefault(); film = null; v.hidden = true; });
    return {off(){ film = null; v.hidden = true; }, go(){ if (v.width !== cv.width || v.height !== cv.height){ v.width = cv.width; v.height = cv.height; } gl.viewport(0, 0, v.width, v.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); const s = fit * cam.z, hy = (300 - cam.y) * s / vh + .5; gl.uniform1f(U.t, t % 600); gl.uniform1f(U.n, dark); gl.uniform1f(U.lod, Math.log2(dpr / 2)); gl.uniform1f(U.hz, hy); gl.uniform2f(U.sun, .1 - (cam.x / W - .5) * .5, -.12); gl.drawArrays(gl.TRIANGLES, 0, 3); }};
  }

  
  function open(){
    if (!el) make(); on = true; paused = true; drag = null; el.hidden = false; el.classList.remove('shy'); shy = false; tab = ''; sel = null; place = null; bub = null; dust = []; work = {}; notes = []; land = RM ? 9 : 0; dark = night(); res = 2; size(); crowd(); sky(); panel(true); head(); cam = {x: PORT[0], y: 470, z: 1.35}; hold2(); to = null; later(RM ? 0 : 2.3, () => { if (on && !tab && !to) to = {x: growth() ? 560 : 330, y: 560, z: 1}; });
    for (let k = 0; k < 6; k++) if (S.base[k]) bIm(k); el.animate([{opacity: 0}, {opacity: 1}], {duration: 380}); music('home'); tip(S.homeSeen ? pickOf(['Welcome back, boss.', 'All is peaceful at the base.', 'The stars are bright today.']) : 'Drag to look around. Tap buildings or people to upgrade them.', S.homeSeen ? 3 : 8); S.homeSeen = 1; save();
  }
  function close(){ on = false; place = null; el.hidden = true; paused = false; save(); music(songOf()); if (queue.length) show(queue.shift()); }
  function frame(dt){
    if (dt > .042 && dt < .1) slow++; else slow = Math.max(0, slow - 1); if (slow > 70){ slow = 0; if (res > 1.5){ res = 1.5; size(); } else if (film) film.off(); else if (res > 1){ res = 1; size(); } }
    earn(rate() * dt); step(dt); draw(); film?.go();
  } let headT = 0;
  return {open, close, frame, get on(){ return on; }, get cam(){ return cam; }, look, free, tapAt: tap, people: () => people, news: () => { const w = wants(); return w.b || w.s || w.c || S.base.some((l, k) => l && ready(k)); }, hits: () => hits, growth, glowOf: n => glowMap(im(n)), lit: () => lit.map(q => [q[0].src.slice(-9), q[4]]), debug: () => ({film: !!film, res, tab, sel, place, work, land, dark, panelH})};
})();

/* Teambuilder: seletor próprio (folha que sobe no celular, janela no PC) para espécie, item, habilidade,
   natureza, tera e golpes. Busca, ícones e descrição de cada opção. As descrições vêm dos textos do
   Pokémon Showdown (em inglês) e ficam guardadas no aparelho depois da primeira vez. */
(() => {
const SPR = 'https://play.pokemonshowdown.com/sprites/';
const RAW = 'https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data/text/';
const DK = 'orbe-descs-v1';
window.DESCS = (() => { try { return JSON.parse(localStorage.getItem(DK)) || null; } catch (e) { return null; } })() || {items: {}, abilities: {}, moves: {}};
const carregaDescs = async () => {
  if (Object.keys(DESCS.abilities).length > 100) return;
  const le = async (arq, k) => { const t = await fetch(RAW + arq).then(r => r.text());
    for (const m of t.matchAll(/^\t(\w+): \{\n([\s\S]*?)^\t\},?$/gm)) { const d = /^\t\tshortDesc: "((?:[^"\\]|\\.)*)"/m.exec(m[2]) || /^\t\tdesc: "((?:[^"\\]|\\.)*)"/m.exec(m[2]); if (d) DESCS[k][m[1]] = d[1].replace(/\\"/g, '"'); } };
  try { await Promise.all([le('items.ts', 'items'), le('abilities.ts', 'abilities'), le('moves.ts', 'moves')]); localStorage.setItem(DK, JSON.stringify(DESCS)); if (typeof desenharCartas === 'function') desenharCartas(); } catch (e) {}
};
/* habilidades no idioma escolhido nas Configurações (orbe-idioma). Nomes e textos: PokéAPI; português: tradução do texto do Showdown */
const lang = () => localStorage.getItem('orbe-idioma') || 'pt';
let HB = {}, HBL = '';
const carregaHabs = async () => { const l = lang(); if (l === 'en' || l === HBL) { if (l === 'en') { HB = {}; HBL = 'en'; } return; }
  try { HB = await fetch('habs/' + l + '.json').then(r => r.json()); HBL = l; } catch (e) { HB = {}; } };
window.habTxt = n => { const k = id(n || ''), en = (DESCS.abilities || {})[k] || '', x = HB[k];
  if (!x) return {nome: n, orig: '', desc: en};
  if (typeof x === 'string') return {nome: n, orig: '', desc: x};
  return {nome: x[0] || n, orig: x[0] && x[0] !== n ? n : '', desc: x[1] || en}; };
addEventListener('orbe-idioma', async () => { await carregaHabs(); if (typeof edit !== 'undefined' && edit >= 0) desenharCartas(); });
carregaHabs().then(() => { if (typeof edit !== 'undefined' && edit >= 0) desenharCartas(); });
carregaDescs(); if (typeof edit !== "undefined" && edit >= 0) desenharCartas();

/* aprendizado: carregado só quando abre a lista de golpes */
let APR = null;
const carregaApr = () => APR || (APR = new Promise(ok => { if (exports.BattleLearnsets) return ok(exports.BattleLearnsets);
  const s = document.createElement('script'); s.src = 'https://play.pokemonshowdown.com/data/learnsets.js'; s.onload = () => ok(exports.BattleLearnsets || null); s.onerror = () => ok(null); document.head.append(s); }));
function aprende(LS, esp) {
  const out = new Set(); let d = DEX[id(esp)], guarda = 0;
  const junta = k => { const l = (LS[k] || {}).learnset; if (l) for (const m in l) out.add(m); };
  while (d && guarda++ < 6) { junta(id(d.name)); if (d.baseSpecies && d.baseSpecies !== d.name) junta(id(d.baseSpecies)); if (d.changesFrom) junta(id(d.changesFrom)); d = d.prevo ? DEX[id(d.prevo)] : null; }
  return out;
}

const TC = TCOR;
const tIco = t => `<img class="tico" src="${SPR}types/${t}.png" alt="${t}" title="${t}">`;
const iIco = it => { const k = (it && it.spritenum) || 0; return `<span class="iico" style="background-position:-${(k % 16) * 24}px -${Math.floor(k / 16) * 24}px"></span>`; };
const POP = ['Choice Specs', 'Choice Band', 'Choice Scarf', 'Life Orb', 'Focus Sash', 'Leftovers', 'Sitrus Berry', 'Assault Vest', 'Rocky Helmet', 'Safety Goggles', 'Covert Cloak', 'Clear Amulet', 'Mental Herb', 'Booster Energy', 'Covert Cloak', 'Lum Berry', 'Weakness Policy', 'Expert Belt', 'Light Clay', 'Heavy-Duty Boots', 'Eviolite', 'Rusted Sword', 'Rusted Shield', 'Griseous Core', 'Adamant Crystal', 'Lustrous Globe', 'Red Orb', 'Blue Orb', 'Damp Rock', 'Heat Rock', 'Room Service', 'Mirror Herb', 'Throat Spray', 'Loaded Dice', 'Wide Lens', 'Scope Lens', 'Black Sludge', 'Quick Claw', 'Shuca Berry', 'Occa Berry', 'Yache Berry', 'Chople Berry', 'Roseli Berry', 'Colbur Berry'];

/* ---------- a folha ---------- */
const fl = document.createElement('div'); fl.id = 'seletor'; fl.hidden = true;
fl.innerHTML = `<div class="sel-fundo" data-selx></div><div class="sel-caixa" role="dialog" aria-modal="true" aria-labelledby="selT">
 <div class="sel-pega" aria-hidden="true"></div>
 <div class="sel-h"><b id="selT"></b><button class="sel-x" data-selx aria-label="Fechar"><span class="ti ti-x"></span></button></div>
 <div class="sel-busca"><span class="ti ti-search"></span><input id="selQ" placeholder="Buscar…" autocomplete="off" aria-label="Buscar"></div>
 <div class="sel-chips" id="selC"></div>
 <div class="sel-lista" id="selL" role="listbox"></div></div>`;
document.body.append(fl);
/* teclado do celular: a folha sobe para ficar acima dele */
const vv = window.visualViewport;
const ajusta = () => { if (!vv) return; const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop);
  fl.style.setProperty('--kb', kb + 'px'); fl.style.setProperty('--vh', vv.height + 'px'); };
if (vv) { vv.addEventListener('resize', ajusta); vv.addEventListener('scroll', ajusta); }
let ATUAL = null;
function abre(cfg) {
  ATUAL = Object.assign({filtro: '', chip: cfg.chips ? cfg.chips[0][0] : ''}, cfg);
  $('#selT').textContent = cfg.titulo; $('#selQ').value = ''; $('.sel-busca').hidden = !!cfg.semBusca;
  fl.hidden = false; document.body.classList.add('sel-aberto'); desenha();
  if (!cfg.semBusca && matchMedia('(pointer:fine)').matches) setTimeout(() => $('#selQ').focus(), 50);
}
function fecha() { fl.hidden = true; document.body.classList.remove('sel-aberto'); ATUAL = null; }
let mostrados = 0;
function filtrados() { const q = id($('#selQ').value), c = ATUAL.chip;
  return ATUAL.itens.filter(x => (!q || x.busca.includes(q)) && (!c || !x.chips || x.chips.includes(c) || (q && c !== 'dele'))); }
function desenha(mais) {
  if (!ATUAL) return; const l = filtrados(), L = $('#selL');
  $('#selC').innerHTML = (ATUAL.chips || []).map(([k, t]) => `<button class="sel-chip ${k === ATUAL.chip ? 'on' : ''}" data-selc="${k}">${t}</button>`).join('');
  $('#selC').hidden = !ATUAL.chips;
  if (!mais) { mostrados = 0; L.innerHTML = ''; L.scrollTop = 0; }
  const fatia = l.slice(mostrados, mostrados + 80); mostrados += fatia.length;
  L.insertAdjacentHTML('beforeend', fatia.map(x => `<button class="sel-op ${x.v === ATUAL.atual ? 'on' : ''}" role="option" data-selv="${esc(x.v)}">${x.html}</button>`).join(''));
  if (!l.length) L.innerHTML = `<p class="sel-vazio">${ATUAL.vazio || 'Nada com esse nome.'}</p>`;
}
$('#selL').addEventListener('scroll', e => { const L = e.target; if (L.scrollTop + L.clientHeight > L.scrollHeight - 300 && ATUAL && mostrados < filtrados().length) desenha(true); }, {passive: true});
$('#selQ').addEventListener('input', () => desenha());
fl.addEventListener('click', e => {
  if (e.target.closest('[data-selx]')) return fecha();
  const c = e.target.closest('[data-selc]'); if (c) { ATUAL.chip = c.dataset.selc; return desenha(); }
  const o = e.target.closest('[data-selv]'); if (o && ATUAL) { const f = ATUAL.onPick, v = o.dataset.selv; fecha(); f(v); }
});
addEventListener('keydown', e => { if (fl.hidden) return; if (e.key === 'Escape') fecha();
  if (e.key === 'Enter' && e.target.id === 'selQ') { const p = $('#selL [data-selv]'); if (p) p.click(); } });
/* arrastar a alça para baixo fecha (celular) */
let y0 = null; fl.querySelector('.sel-pega').addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, {passive: true});
fl.querySelector('.sel-pega').addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 60) fecha(); y0 = null; }, {passive: true});

/* ---------- listas ---------- */
const dsc = (k, n) => esc((DESCS[k] || {})[id(n)] || '');
function listaEspecie() {
  return Object.values(DEX).filter(d => d.num > 0 && !d.isNonstandard && !d.battleOnly && !/-Totem|Gmax/.test(d.name)).sort((a, b) => a.num - b.num || a.name.localeCompare(b.name)).map(d => {
    const bst = Object.values(d.baseStats || {}).reduce((a, b) => a + b, 0);
    return {v: d.name, busca: id(d.name) + ' ' + (d.types || []).map(id).join(' '), chips: [d.tier === 'Uber' || d.tier === 'AG' || /Restricted|Legendary|Mythical/.test((d.tags || []).join()) ? 'lend' : 'outros', 'todos'],
      html: `<img class="sel-spr" loading="lazy" src="${SPR}gen5/${sid(d.name)}.png" alt="" onerror="this.style.visibility='hidden'"><span class="sel-tx"><b>${esc(d.name)}</b><small>${(d.types || []).map(tIco).join('')} <span>BST ${bst}</span></small></span>`};
  });
}
function listaItem() {
  const todos = Object.values(ITM).filter(x => x.name && !x.isNonstandard && !x.isPokeball);
  const ord = x => { const i = POP.indexOf(x.name); return i < 0 ? 999 : i; };
  return todos.sort((a, b) => ord(a) - ord(b) || a.name.localeCompare(b.name)).map(x => ({v: x.name, busca: id(x.name) + ' ' + id((DESCS.items || {})[id(x.name)] || ''), chips: [POP.includes(x.name) ? 'pop' : 'outros', 'todos', /Berry$/.test(x.name) ? 'baga' : ''],
    html: `${iIco(x)}<span class="sel-tx"><b>${esc(x.name)}</b><small>${dsc('items', x.name) || '&nbsp;'}</small></span>`})).concat([{v: '', busca: 'nenhum', chips: ['pop', 'todos', 'outros'], html: '<span class="iico vazio"><span class="ti ti-ban"></span></span><span class="sel-tx"><b>Sem item</b></span>'}]);
}
function listaMov(esp, LS) {
  const pode = LS ? aprende(LS, esp) : null;
  return Object.values(MOV).filter(m => m.name && !m.isNonstandard && !m.isZ && !m.isMax && m.id !== 'struggle').sort((a, b) => a.name.localeCompare(b.name)).map(m => ({
    v: m.name, busca: id(m.name) + ' ' + id(m.type), chips: ['todos', !pode || pode.has(id(m.name)) ? 'dele' : ''],
    html: `<span class="sel-mt" style="--tc:${TC[m.type] || '#888'}">${tIco(m.type)}<img class="tico" src="${SPR}categories/${m.category}.png" alt="${m.category}"></span><span class="sel-tx"><b>${esc(m.name)}</b><small>${m.basePower ? 'Poder ' + m.basePower + ' · ' : ''}${m.accuracy === true ? 'sempre acerta' : 'Prec. ' + m.accuracy + '%'}${m.priority ? ' · prioridade ' + (m.priority > 0 ? '+' : '') + m.priority : ''}${dsc('moves', m.name) ? ' · ' + dsc('moves', m.name) : ''}</small></span>`}));
}

/* ---------- ligação com os cartões ---------- */
$('#mCartas').addEventListener('click', async e => {
  const b = e.target.closest('[data-pick]'); if (!b) return; e.preventDefault();
  const c = b.closest('.slot'), i = +c.dataset.i, time = atual(), s = time[i], k = b.dataset.pick;
  const grava = () => { gravar(time); desenharCartas(); };
  if (k === 'especie') abre({titulo: 'Escolher Pokémon', atual: s.especie, chips: [['lend', 'Lendários e Ubers'], ['todos', 'Todos'], ['outros', 'Outros']], itens: listaEspecie(),
    onPick: v => { const d = DEX[id(v)]; s.especie = d.name; s.hab = Object.values(d.abilities || {})[0] || ''; grava(); }});
  else if (k === 'item') abre({titulo: 'Escolher item', atual: s.item, chips: [['pop', 'Mais usados'], ['baga', 'Bagas'], ['todos', 'Todos']], itens: listaItem(), onPick: v => { s.item = v; grava(); }});
  else if (k === 'hab') { const d = DEX[id(s.especie)] || {}, hs = Object.entries(d.abilities || {});
    abre({titulo: 'Habilidade de ' + s.especie, atual: s.hab, semBusca: true, itens: hs.map(([slot, h]) => ({v: h, busca: id(h), html: (t => `<span class="sel-ab">${slot === 'H' ? 'Oculta' : slot === 'S' ? 'Especial' : slot === '0' ? '1ª' : '2ª'}</span><span class="sel-tx"><b>${esc(t.nome)}${t.orig ? ` <i class="hab-orig">${esc(t.orig)}</i>` : ''}</b><small>${esc(t.desc) || 'Descrição carregando…'}</small></span>`)(habTxt(h))})), onPick: v => { s.hab = v; grava(); }}); }
  else if (k === 'nat') abre({titulo: 'Natureza', atual: s.nat, semBusca: true, itens: [{v: '', busca: '', html: '<span class="sel-tx"><b>Neutra</b><small>Não muda nenhum status</small></span>'}].concat(NATS.filter(n => NATE[n]).map(n => ({v: n, busca: id(n),
    html: `<span class="sel-tx"><b>${n}</b></span><span class="sel-nat"><i class="mais">+${STN[NATE[n][0]]}</i><i class="menos">−${STN[NATE[n][1]]}</i></span>`})))
    .concat(NATS.filter(n => !NATE[n]).map(n => ({v: n, busca: id(n), html: `<span class="sel-tx"><b>${n}</b><small>Neutra</small></span>`}))), onPick: v => { s.nat = v; grava(); }});
  else if (k === 'tera') abre({titulo: 'Tipo Tera', atual: s.tera, semBusca: true, itens: [{v: '', busca: '', html: '<span class="sel-tx"><b>Sem Tera definido</b></span>'}].concat(TIPOS.map(t => ({v: t, busca: id(t), html: `<span class="sel-tera" style="--tc:${TC[t] || '#888'}">${tIco(t)}</span><span class="sel-tx"><b>${t}</b></span>`}))), onPick: v => { s.tera = v; grava(); }});
  else if (/^g\d$/.test(k)) { const j = +k[1], LS = await carregaApr();
    abre({titulo: `Golpe ${j + 1} de ${s.especie}`, atual: s.golpes[j] || '', chips: LS ? [['dele', 'Que ele aprende'], ['todos', 'Todos']] : null, itens: listaMov(s.especie, LS).concat([{v: '', busca: 'nenhum', chips: ['dele', 'todos'], html: '<span class="sel-tx"><b>Sem golpe</b></span>'}]),
      onPick: v => { s.golpes[j] = v; s.golpes = s.golpes.filter((g, x) => g || x < 4); grava(); }}); }
});
})();

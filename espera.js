/* Tela de espera da Arena: enquanto procura partida, os Pokémon do time escolhido lutam entre si sozinhos.
   Golpes do próprio set, dano pelo tipo (STAB e efetividade), KO e entra o próximo. Some quando a batalha começa. */
(() => {
const TC = exports.BattleTypeChart || {};
const COR = {Normal:'#a8a77a',Fire:'#ee8130',Water:'#6390f0',Electric:'#f7d02c',Grass:'#7ac74c',Ice:'#96d9d6',Fighting:'#c22e28',Poison:'#a33ea1',Ground:'#e2bf65',Flying:'#a98ff3',Psychic:'#f95587',Bug:'#a6b91a',Rock:'#b6a136',Ghost:'#735797',Dragon:'#6f35fc',Dark:'#705746',Steel:'#b7b7ce',Fairy:'#d685ad'};
const efe = (t, defs) => defs.reduce((m, d) => m * ({0: 1, 1: 2, 2: .5, 3: 0})[((TC[id(d)] || {}).damageTaken || {})[t] ?? 0], 1);
const dorme = ms => new Promise(r => setTimeout(r, ms));
const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('calmo');
const RESERVA = ['Miraidon', 'Koraidon', 'Kyogre', 'Groudon', 'Zacian-Crowned', 'Calyrex-Shadow', 'Rayquaza', 'Eternatus'];
const BG = ['beach', 'city', 'desert', 'forest', 'meadow', 'icecave', 'deepsea', 'skypillar', 'library', 'earthycave'];
const url = (n, costas) => `https://play.pokemonshowdown.com/sprites/${costas ? 'ani-back' : 'ani'}/${sid(n)}.gif`;
const est = (n, costas) => `https://play.pokemonshowdown.com/sprites/${costas ? 'gen5-back' : 'gen5'}/${sid(n)}.png`;

const el = document.createElement('div'); el.id = 'espera'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Procurando partida');
el.innerHTML = `<div class="es-card">
  <div class="es-h"><span class="es-orb" aria-hidden="true"></span><div><b>Procurando oponente…</b><small id="esT">0:00</small></div><button class="es-min" id="esMin" title="Minimizar" aria-label="Minimizar"><i class="ti ti-minimize"></i></button></div>
  <div class="es-campo" id="esCampo">
   <div class="es-hp op" id="esHpB"></div><div class="es-mon op" id="esB"></div>
   <div class="es-hp eu" id="esHpA"></div><div class="es-mon eu" id="esA"></div>
   <div class="es-fala" id="esFala" aria-live="polite"></div>
  </div>
  <p class="es-nota">Enquanto isso, seu time treina entre si. <span id="esPlacar"></span></p>
  <div class="es-ac"><button class="btn" id="esCancela"><i class="ti ti-x"></i>Cancelar busca</button><button class="btn" id="esSom"><i class="ti ti-layout-dashboard"></i>Ver o lobby</button></div>
 </div>`;
document.body.append(el);
const pill = document.createElement('button'); pill.id = 'esPill'; pill.hidden = true; pill.innerHTML = '<span class="es-orb" aria-hidden="true"></span><span>Procurando… <b id="esPT">0:00</b></span>';
document.body.append(pill);

let rodando = false, minimizado = false, t0 = 0, sessao = 0;
const vitorias = {};
function time() {
  const t = TIMES[timeAtual], ms = t ? lerTexto(t.texto || '').filter(s => DEX[id(s.especie)]) : [];
  const lista = ms.length >= 2 ? ms : RESERVA.map(e => ({especie: e, golpes: []}));
  return lista.map(s => { const d = DEX[id(s.especie)] || {}, tipos = d.types || ['Normal'];
    let gs = (s.golpes || []).map(g => MOV[id(g)]).filter(Boolean);
    if (!gs.filter(m => m.category !== 'Status').length) gs = gs.concat(Object.values(MOV).filter(m => tipos.includes(m.type) && m.basePower >= 80 && m.basePower <= 120 && !m.isZ && !m.isMax).slice(0, 2));
    return {nome: s.especie, tipos, golpes: gs, hp: 100, spe: (d.baseStats || {}).spe || 80}; });
}
const hpHtml = m => `<b>${esc(m.nome)}</b><div class="es-bar"><i style="width:${m.hp}%" class="${m.hp <= 20 ? 'l' : m.hp <= 50 ? 'm' : ''}"></i></div>`;
function entra(lado, m) {
  const box = $(lado === 'A' ? '#esA' : '#esB'), hp = $(lado === 'A' ? '#esHpA' : '#esHpB');
  box.innerHTML = `<img src="${url(m.nome, lado === 'A')}" alt="${esc(m.nome)}" onerror="this.onerror=null;this.src='${est(m.nome, lado === 'A')}'">`;
  box.className = 'es-mon ' + (lado === 'A' ? 'eu' : 'op') + ' entra'; hp.innerHTML = hpHtml(m);
}
const fala = t => { $('#esFala').textContent = t; };
async function golpe(ladoAt, at, df) {
  const s = sessao, mv = at.golpes[Math.floor(Math.random() * at.golpes.length)] || {name: 'Tackle', type: 'Normal', category: 'Physical', basePower: 40};
  const A = $(ladoAt === 'A' ? '#esA' : '#esB'), D = $(ladoAt === 'A' ? '#esB' : '#esA'), cor = COR[mv.type] || '#ccc';
  fala(`${at.nome} usou ${mv.name}!`);
  A.classList.remove('ataca', 'aura'); void A.offsetWidth;
  if (mv.category === 'Status') { A.style.setProperty('--cor', cor); A.classList.add('aura'); await dorme(1100); return s === sessao; }
  A.classList.add('ataca');
  if (!calmo()) { const pr = document.createElement('i'); pr.className = 'es-proj ' + (ladoAt === 'A' ? 'ida' : 'volta'); pr.style.setProperty('--cor', cor); $('#esCampo').append(pr); setTimeout(() => pr.remove(), 800); }
  await dorme(650); if (s !== sessao) return false;
  const e = efe(mv.type, df.tipos), stab = at.tipos.includes(mv.type) ? 1.5 : 1;
  const dano = e ? Math.max(4, Math.round((mv.basePower || 60) / 100 * (14 + Math.random() * 14) * stab * e)) : 0;
  df.hp = Math.max(0, df.hp - dano);
  D.classList.remove('leva'); void D.offsetWidth; if (dano) D.classList.add('leva');
  const n = document.createElement('span'); n.className = 'es-num'; n.textContent = dano ? '-' + dano + '%' : 'imune'; D.append(n); setTimeout(() => n.remove(), 1000);
  $(ladoAt === 'A' ? '#esHpB' : '#esHpA').innerHTML = hpHtml(df);
  if (e > 1) fala('É super efetivo!'); else if (e === 0) fala(`Não afeta ${df.nome}…`); else if (e < 1) fala('Não é muito efetivo…');
  await dorme(e === 1 ? 700 : 1100); return s === sessao;
}
async function luta() {
  const s = ++sessao, fila = time().sort(() => Math.random() - .5);
  $('#esCampo').style.setProperty('--bg', `url(https://play.pokemonshowdown.com/sprites/gen6bgs/bg-${BG[Math.floor(Math.random() * BG.length)]}.jpg)`);
  let a = fila.shift(), b = fila.shift(); entra('A', a); entra('B', b); fala(`${a.nome} contra ${b.nome}!`); await dorme(1300);
  while (rodando && s === sessao) {
    const [p1, l1, p2] = a.spe >= b.spe ? [a, 'A', b] : [b, 'B', a], l2 = l1 === 'A' ? 'B' : 'A';
    if (!await golpe(l1, p1, p2)) return;
    if (p2.hp > 0 && !await golpe(l2, p2, p1)) return;
    for (const [m, lado] of [[a, 'A'], [b, 'B']]) if (m.hp <= 0) {
      const box = $(lado === 'A' ? '#esA' : '#esB'); box.classList.add('cai'); fala(`${m.nome} desmaiou!`);
      const ganhou = m === a ? b : a; vitorias[ganhou.nome] = (vitorias[ganhou.nome] || 0) + 1; placar();
      await dorme(1200); if (s !== sessao) return;
      fila.push(Object.assign(m, {hp: 100}));
      ganhou.hp = Math.min(100, ganhou.hp + 35); $(ganhou === a ? '#esHpA' : '#esHpB').innerHTML = hpHtml(ganhou);
      const novo = fila.shift(); if (m === a) a = novo; else b = novo; entra(lado, novo); fala(`Vai, ${novo.nome}!`); await dorme(1000);
    }
  }
}
function placar() { const top = Object.entries(vitorias).sort((x, y) => y[1] - x[1])[0]; $('#esPlacar').textContent = top ? `Quem mais ganhou: ${top[0]} (${top[1]}).` : ''; }
const relogio = () => { const s = Math.floor((Date.now() - t0) / 1000), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('#esT').textContent = t; $('#esPT').textContent = t; };
function mostra(v) {
  if (v === rodando) return; rodando = v;
  if (v) { t0 = Date.now(); minimizado = false; el.hidden = false; pill.hidden = true; document.body.classList.add('esperando'); luta(); }
  else { sessao++; el.hidden = true; pill.hidden = true; document.body.classList.remove('esperando'); }
}
$('#esMin').onclick = $('#esSom').onclick = () => { minimizado = true; el.hidden = true; pill.hidden = false; sessao++; };
pill.onclick = () => { minimizado = false; pill.hidden = true; el.hidden = false; luta(); };
$('#esCancela').onclick = () => enviar('', '/cancelsearch');
addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) $('#esMin').click(); });
setInterval(() => { const quer = !!buscando && !(salaAtiva && B[salaAtiva] && !B[salaAtiva].fim); if (quer !== rodando) mostra(quer); if (rodando) relogio(); }, 400);
})();

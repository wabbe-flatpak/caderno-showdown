/* Tela de espera da Arena: enquanto procura partida, os Pokémon do time escolhido lutam entre si sozinhos.
   A luta roda na cena do próprio Showdown (sd-cena.html): golpes do set com as animações e os movimentos originais.
   O dano é inventado aqui (tipo, STAB e efetividade) e vira linhas do protocolo do Showdown. Some quando a batalha começa. */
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
  <div class="es-campo" id="esCampo"><iframe id="esF" title="Treino do seu time (tela de espera)" scrolling="no" tabindex="-1"></iframe>
   <span class="es-selo"><i class="ti ti-hourglass"></i>Tela de espera · treino, não é sua partida</span></div>
  <p class="es-nota">Isto é só uma animação: seu time treina entre si enquanto o Showdown procura um oponente. A sua partida abre sozinha quando alguém for encontrado. <span id="esPlacar"></span></p>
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
let pronto = false;
const sd = () => { const w = $('#esF').contentWindow; return pronto && w && w.SD ? w : null; };
/* espera a cena tocar tudo que já recebeu (o turno mostrado chega no último |turn| enviado) */
async function ate(t, s) { for (let i = 0; i < 80; i++) { const w = sd(); if (s !== sessao || !w) return false; const e = w.SD.estado(); if (e && e.turno >= t) return true; await dorme(150); } return s === sessao; }
const nomeDex = m => (DEX[id(m.nome)] || {}).name || m.nome;
async function luta() {
  const s = ++sessao, w = sd(); if (!w) return;
  const fila = time().sort(() => Math.random() - .5), pos = {A: 'p1a', B: 'p2a'}, hp = m => Math.max(0, Math.round(m.hp)) + '/100';
  const ent = (l, m) => [`|switch|${pos[l]}: ${m.nome}|${nomeDex(m)}, L50|${hp(m)}`];
  w.SD.lado('p1'); w.SD.nova('orbe-espera', []);
  try { w.BattleSound.setMute(true); } catch (e) {} /* treino sem som (depois do nova, que reaplica o som salvo) */
  let a = fila.shift(), b = fila.shift(), turno = 1;
  w.SD.add('|player|p1|Seu time||'); w.SD.add('|player|p2|Seu time||'); w.SD.add('|gametype|singles'); w.SD.add('|gen|9'); w.SD.add('|start');
  [...ent('A', a), ...ent('B', b), '|turn|1'].forEach(l => w.SD.add(l));
  if (!await ate(1, s)) return;
  const golpe = (la, at, df, L) => { const ld = la === 'A' ? 'B' : 'A';
    const mv = at.golpes[Math.floor(Math.random() * at.golpes.length)] || {name: 'Tackle', type: 'Normal', category: 'Physical', basePower: 40};
    L.push(`|move|${pos[la]}: ${at.nome}|${mv.name}|${pos[ld]}: ${df.nome}`);
    if (mv.category === 'Status') return;
    const e = efe(mv.type, df.tipos), stab = at.tipos.includes(mv.type) ? 1.5 : 1;
    if (!e) { L.push(`|-immune|${pos[ld]}: ${df.nome}`); return; }
    df.hp = Math.max(0, df.hp - Math.max(4, Math.round((mv.basePower || 60) / 100 * (14 + Math.random() * 14) * stab * e)));
    if (e > 1) L.push(`|-supereffective|${pos[ld]}: ${df.nome}`); else if (e < 1) L.push(`|-resisted|${pos[ld]}: ${df.nome}`);
    L.push(`|-damage|${pos[ld]}: ${df.nome}|${hp(df)}`); if (df.hp <= 0) L.push(`|faint|${pos[ld]}: ${df.nome}`); };
  while (rodando && s === sessao) {
    const L = [], [p1, l1, p2] = a.spe >= b.spe ? [a, 'A', b] : [b, 'B', a], l2 = l1 === 'A' ? 'B' : 'A';
    golpe(l1, p1, p2, L); if (p2.hp > 0) golpe(l2, p2, p1, L);
    L.push('|upkeep');
    for (const [m, lado] of [[a, 'A'], [b, 'B']]) if (m.hp <= 0) {
      const ganhou = m === a ? b : a; vitorias[ganhou.nome] = (vitorias[ganhou.nome] || 0) + 1; placar();
      ganhou.hp = Math.min(100, ganhou.hp + 35); L.push(`|-heal|${pos[ganhou === a ? 'A' : 'B']}: ${ganhou.nome}|${hp(ganhou)}`);
      fila.push(Object.assign(m, {hp: 100})); const novo = fila.shift(); if (m === a) a = novo; else b = novo; L.push(...ent(lado, novo));
    }
    L.push('|turn|' + (++turno)); L.forEach(l => w.SD.add(l));
    if (!await ate(turno, s)) return;
    /* a partida de treino cresce sem fim: recomeça a cena de vez em quando para não pesar */
    if (turno > 40) { luta(); return; }
  }
}
function placar() { const top = Object.entries(vitorias).sort((x, y) => y[1] - x[1])[0]; $('#esPlacar').textContent = top ? `Quem mais ganhou: ${top[0]} (${top[1]}).` : ''; }
const relogio = () => { const s = Math.floor((Date.now() - t0) / 1000), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('#esT').textContent = t; $('#esPT').textContent = t; };
function mostra(v) {
  if (v === rodando) return; rodando = v;
  if (v) { t0 = Date.now(); minimizado = false; el.hidden = false; pill.hidden = true; document.body.classList.add('esperando'); cena(); }
  else { sessao++; { const w = sd(); if (w) w.SD.pause(); } el.hidden = true; pill.hidden = true; document.body.classList.remove('esperando'); }
}
$('#esMin').onclick = $('#esSom').onclick = () => { minimizado = true; el.hidden = true; pill.hidden = false; sessao++; const w = sd(); if (w) w.SD.pause(); };
/* a cena só carrega na primeira espera; depois é reaproveitada */
function cena() { const f = $('#esF'); if (f.src) { luta(); return; } f.onload = () => { pronto = true; if (rodando && !el.hidden) luta(); }; f.src = 'sd-cena.html?v=11'; }
pill.onclick = () => { minimizado = false; pill.hidden = true; el.hidden = false; cena(); };
$('#esCancela').onclick = () => enviar('', '/cancelsearch');
addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) $('#esMin').click(); });
setInterval(() => { const quer = !!buscando && !(salaAtiva && B[salaAtiva] && !B[salaAtiva].fim); if (quer !== rodando) mostra(quer); if (rodando) relogio(); }, 400);
})();

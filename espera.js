/* Tela de espera da Arena: enquanto procura partida, joguinhos simples com sprites do Showdown.
   Blocos (peças que caem, com Poké Balls), Campo minado (Voltorbs), Memória (pares de Pokémon) e Sombra (adivinhe o Pokémon).
   Recordes ficam no navegador. A tela some sozinha quando a partida começa. */
(() => {
/* ícones das folhas de sprites do Showdown (o mesmo cálculo do cliente oficial) */
const ICON = n => { const k = (DEX[id(n)] || {}).num || 0; return `background:url(https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png) no-repeat -${k % 12 * 40}px -${Math.floor(k / 12) * 30}px`; };
const ITEM = n => { const k = (ITM[id(n)] || {}).spritenum || 0; return `background:url(https://play.pokemonshowdown.com/sprites/itemicons-sheet.png) no-repeat -${k % 16 * 24}px -${Math.floor(k / 16) * 24}px`; };
const spr = n => `https://play.pokemonshowdown.com/sprites/gen5/${sid(n)}.png`;
const sprAlt = n => `https://play.pokemonshowdown.com/sprites/dex/${sid(n)}.png`;
const img = (n, cls) => `<img class="${cls || ''}" src="${spr(n)}" alt="" draggable="false" onerror="this.onerror=null;this.src='${sprAlt(n)}'">`;
const sorteia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const REC_K = 'orbe-jogos', rec = (() => { try { return JSON.parse(localStorage.getItem(REC_K)) || {}; } catch (e) { return {}; } })();
const salvaRec = () => { try { localStorage.setItem(REC_K, JSON.stringify(rec)); } catch (e) {} };
/* Pokémon "normais" (sem formas), para memória e sombra; o time escolhido entra primeiro */
let BASE = null;
const base = () => BASE || (BASE = Object.values(DEX).filter(d => d.num > 0 && d.num <= 1025 && !d.forme && !d.battleOnly).map(d => d.name));
function doTime() { const t = TIMES[timeAtual]; return t ? lerTexto(t.texto || '').map(s => s.especie).filter(e => DEX[id(e)]) : []; }

const el = document.createElement('div'); el.id = 'espera'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Procurando partida');
el.innerHTML = `<div class="es-card">
  <div class="es-h"><span class="es-orb" aria-hidden="true"></span><div><b>Procurando oponente…</b><small id="esT">0:00</small></div><button class="es-min" id="esMin" title="Minimizar" aria-label="Minimizar"><i class="ti ti-minimize"></i></button></div>
  <p class="es-selo"><i class="ti ti-hourglass"></i>Tela de espera: jogue enquanto o Showdown procura um oponente. Sua partida abre sozinha.</p>
  <div class="es-abas" role="tablist">
   <button role="tab" data-j="blocos"><i class="ti ti-layout-grid"></i>Blocos</button>
   <button role="tab" data-j="minado"><i class="ti ti-bomb"></i>Campo minado</button>
   <button role="tab" data-j="memoria"><i class="ti ti-cards"></i>Memória</button>
   <button role="tab" data-j="sombra"><i class="ti ti-question-mark"></i>Sombra</button>
  </div>
  <div class="es-jogo" id="esJogo"></div>
  <div class="es-ac"><button class="btn" id="esCancela"><i class="ti ti-x"></i>Cancelar busca</button><button class="btn" id="esSom"><i class="ti ti-layout-dashboard"></i>Ver o lobby</button></div>
 </div>`;
document.body.append(el);
const pill = document.createElement('button'); pill.id = 'esPill'; pill.hidden = true; pill.innerHTML = '<span class="es-orb" aria-hidden="true"></span><span>Procurando… <b id="esPT">0:00</b></span>';
document.body.append(pill);
const J = () => $('#esJogo');
let jogo = localStorage.getItem('orbe-jogo') || 'blocos', para = () => {};

/* ---------- Blocos: peças que caem; cada peça é uma Poké Ball diferente ---------- */
const BOLAS = ['Poke Ball', 'Great Ball', 'Ultra Ball', 'Master Ball', 'Premier Ball', 'Dusk Ball', 'Quick Ball'];
const PECAS = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]];
let blocosTecla = null;
function blocos() {
  const W = 10, H = 18, g = Array.from({length: H}, () => Array(W).fill(0));
  let p, px, py, pv, pts = 0, linhas = 0, fim = false, tick = null, prox = Math.floor(Math.random() * 7);
  J().innerHTML = `<div class="bl"><div class="bl-g" id="blG"></div><div class="bl-lado">
    <div class="es-k">Próxima</div><div class="bl-prox" id="blP"></div>
    <div class="es-k">Pontos</div><b id="blPts">0</b><div class="es-k">Linhas</div><b id="blL">0</b>
    <div class="es-k">Recorde</div><b id="blR">${rec.blocos || 0}</b>
    <p class="es-dica">← → move · ↑ gira · ↓ desce · espaço larga</p>
    <div class="bl-bt"><button data-b="e" aria-label="Esquerda"><i class="ti ti-arrow-left"></i></button><button data-b="g" aria-label="Girar"><i class="ti ti-rotate-clockwise"></i></button><button data-b="d" aria-label="Direita"><i class="ti ti-arrow-right"></i></button><button data-b="b" aria-label="Descer"><i class="ti ti-arrow-down"></i></button><button data-b="l" aria-label="Largar"><i class="ti ti-arrow-bar-to-down"></i></button></div>
  </div></div>`;
  const G = $('#blG'); G.innerHTML = '<i></i>'.repeat(W * H); const C = [...G.children];
  const bate = (m, x, y) => m.some((r, i) => r.some((v, j) => v && (x + j < 0 || x + j >= W || y + i >= H || (y + i >= 0 && g[y + i][x + j]))));
  const gira = m => m[0].map((_, j) => m.map(r => r[j]).reverse());
  const desenha = () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = g[y][x]; const i = y - py, j = x - px;
      if (!fim && p && i >= 0 && i < p.length && j >= 0 && j < p[0].length && p[i][j]) v = pv + 1;
      const c = C[y * W + x]; if (c._v !== v) { c._v = v; c.style.cssText = v ? ITEM(BOLAS[v - 1]) : ''; c.className = v ? 'on' : ''; } }
    $('#blPts').textContent = pts; $('#blL').textContent = linhas;
  };
  const nova = () => { pv = prox; p = PECAS[pv]; prox = Math.floor(Math.random() * 7); px = Math.floor((W - p[0].length) / 2); py = -1;
    $('#blP').innerHTML = PECAS[prox].map(r => `<div>${r.map(v => `<i style="${v ? ITEM(BOLAS[prox]) : ''}"></i>`).join('')}</div>`).join('');
    if (bate(p, px, py + 1)) acaba(); };
  const acaba = () => { fim = true; clearInterval(tick); if (pts > (rec.blocos || 0)) { rec.blocos = pts; salvaRec(); }
    J().querySelector('.bl').insertAdjacentHTML('beforeend', `<div class="es-fim"><b>Fim de jogo!</b><span>${pts} pontos</span><button class="btn sm" id="blDe"><i class="ti ti-refresh"></i>Jogar de novo</button></div>`);
    $('#blDe').onclick = () => abreJogo('blocos'); };
  const fixa = () => { p.forEach((r, i) => r.forEach((v, j) => { if (v && py + i >= 0) g[py + i][px + j] = pv + 1; }));
    let n = 0; for (let y = H - 1; y >= 0; y--) if (g[y].every(Boolean)) { g.splice(y, 1); g.unshift(Array(W).fill(0)); n++; y++; }
    if (n) { linhas += n; pts += [0, 100, 300, 500, 800][n]; ritmo(); }
    if (py < 0) { desenha(); acaba(); return; } nova(); };
  const cai = () => { if (fim) return; if (bate(p, px, py + 1)) fixa(); else py++; desenha(); };
  const ritmo = () => { clearInterval(tick); tick = setInterval(cai, Math.max(110, 650 - linhas * 18)); };
  const acao = b => { if (fim) return;
    if (b === 'e' && !bate(p, px - 1, py)) px--; else if (b === 'd' && !bate(p, px + 1, py)) px++;
    else if (b === 'b') { cai(); pts++; } else if (b === 'g') { const r = gira(p); for (const d of [0, -1, 1, -2, 2]) if (!bate(r, px + d, py)) { p = r; px += d; break; } }
    else if (b === 'l') { while (!bate(p, px, py + 1)) { py++; pts += 2; } fixa(); }
    desenha(); };
  J().querySelector('.bl-bt').onclick = e => { const b = e.target.closest('[data-b]'); if (b) acao(b.dataset.b); };
  blocosTecla = e => { const k = {ArrowLeft: 'e', ArrowRight: 'd', ArrowDown: 'b', ArrowUp: 'g', ' ': 'l'}[e.key]; if (!k) return; e.preventDefault(); acao(k); };
  nova(); desenha(); ritmo();
  para = () => { clearInterval(tick); blocosTecla = null; };
}

/* ---------- Campo minado: as minas são Voltorbs ---------- */
function minado() {
  const W = 9, H = 9, M = 10; let minas = null, aberto = 0, fim = false, t0 = 0, tick = null, bandeira = false;
  const cel = Array.from({length: W * H}, () => ({m: false, n: 0, a: false, f: false}));
  J().innerHTML = `<div class="mi"><div class="mi-top"><span><i class="ti ti-bomb"></i><b id="miR">${M}</b></span><span><i class="ti ti-clock"></i><b id="miT">0</b>s</span>
    <span class="soft">Recorde: <b>${rec.minado ? rec.minado + 's' : '—'}</b></span><button class="btn sm" id="miBand"><i class="ti ti-flag"></i>Marcar</button></div>
    <div class="mi-g" id="miG">${'<button></button>'.repeat(W * H)}</div><p class="es-dica">Clique para abrir. Botão direito (ou "Marcar") põe uma Poké Ball onde tem Voltorb.</p></div>`;
  const Q = [...$('#miG').children], viz = i => { const x = i % W, y = Math.floor(i / W), r = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if ((dx || dy) && a >= 0 && a < W && b >= 0 && b < H) r.push(b * W + a); } return r; };
  const planta = livre => { const ok = new Set([livre, ...viz(livre)]); minas = sorteia([...cel.keys()].filter(i => !ok.has(i))).slice(0, M);
    minas.forEach(i => { cel[i].m = true; viz(i).forEach(v => cel[v].n++); }); t0 = Date.now(); tick = setInterval(() => { $('#miT').textContent = Math.floor((Date.now() - t0) / 1000); }, 500); };
  const pinta = i => { const c = cel[i], b = Q[i]; b.className = (c.a ? 'a' : '') + (c.a && c.n && !c.m ? ' n' + c.n : '');
    b.innerHTML = c.a ? (c.m ? `<span class="ic" style="${ICON('Voltorb')}"></span>` : c.n || '') : c.f ? `<span class="it" style="${ITEM('Poke Ball')}"></span>` : ''; };
  const fecha = ganhou => { fim = true; clearInterval(tick); const s = Math.floor((Date.now() - t0) / 1000);
    cel.forEach((c, i) => { if (c.m && !c.a) { c.a = true; pinta(i); } });
    if (ganhou && (!rec.minado || s < rec.minado)) { rec.minado = s; salvaRec(); }
    J().querySelector('.mi').insertAdjacentHTML('beforeend', `<div class="es-fim"><b>${ganhou ? 'Limpou o campo!' : 'Voltorb explodiu!'}</b><span>${ganhou ? s + ' segundos' : 'Tente de novo'}</span><button class="btn sm" id="miDe"><i class="ti ti-refresh"></i>Jogar de novo</button></div>`);
    $('#miDe').onclick = () => abreJogo('minado'); };
  const abre = i => { const c = cel[i]; if (c.a || c.f) return; c.a = true; aberto++; pinta(i);
    if (c.m) { Q[i].classList.add('bum'); fecha(false); return; } if (!c.n) viz(i).forEach(abre); };
  const marca = i => { const c = cel[i]; if (c.a || fim) return; c.f = !c.f; pinta(i); $('#miR').textContent = M - cel.filter(x => x.f).length; };
  $('#miG').onclick = e => { const i = Q.indexOf(e.target.closest('button')); if (i < 0 || fim) return; if (bandeira) return marca(i);
    if (!minas) planta(i); abre(i); if (!fim && aberto === W * H - M) fecha(true); };
  $('#miG').oncontextmenu = e => { e.preventDefault(); const i = Q.indexOf(e.target.closest('button')); if (i >= 0) marca(i); };
  $('#miBand').onclick = () => { bandeira = !bandeira; $('#miBand').classList.toggle('on', bandeira); };
  para = () => clearInterval(tick);
}

/* ---------- Memória: 8 pares de Pokémon (o seu time primeiro) ---------- */
function memoria() {
  const nomes = [...new Set([...doTime(), ...sorteia(base())])].slice(0, 8), cartas = sorteia([...nomes, ...nomes]);
  let abertas = [], achou = 0, jogadas = 0, trava = false;
  J().innerHTML = `<div class="me"><div class="mi-top"><span>Jogadas: <b id="meJ">0</b></span><span class="soft">Recorde: <b>${rec.memoria || '—'}</b></span></div>
    <div class="me-g" id="meG">${cartas.map((n, i) => `<button data-i="${i}" aria-label="Carta"><span class="fr">${img(n)}</span><span class="vs"><span class="it" style="${ITEM('Poke Ball')}"></span></span></button>`).join('')}</div></div>`;
  $('#meG').onclick = async e => { const b = e.target.closest('button'); if (!b || trava || b.classList.contains('v') || b.classList.contains('ok')) return;
    b.classList.add('v'); abertas.push(b); if (abertas.length < 2) return;
    jogadas++; $('#meJ').textContent = jogadas; const [x, y] = abertas; abertas = [];
    if (cartas[x.dataset.i] === cartas[y.dataset.i]) { x.classList.add('ok'); y.classList.add('ok'); achou++;
      if (achou === 8) { if (!rec.memoria || jogadas < rec.memoria) { rec.memoria = jogadas; salvaRec(); }
        J().querySelector('.me').insertAdjacentHTML('beforeend', `<div class="es-fim"><b>Todos os pares!</b><span>${jogadas} jogadas</span><button class="btn sm" id="meDe"><i class="ti ti-refresh"></i>Jogar de novo</button></div>`); $('#meDe').onclick = () => abreJogo('memoria'); }
      return; }
    trava = true; await new Promise(r => setTimeout(r, 850)); x.classList.remove('v'); y.classList.remove('v'); trava = false; };
  para = () => {};
}

/* ---------- Sombra: adivinhe o Pokémon pela silhueta ---------- */
function sombra() {
  let seq = 0, prox = null;
  J().innerHTML = `<div class="so"><div class="mi-top"><span>Seguidos: <b id="soS">0</b></span><span class="soft">Recorde: <b id="soR">${rec.sombra || 0}</b></span></div>
    <div class="so-f" id="soF"></div><div class="so-op" id="soO"></div></div>`;
  const rodada = () => { const pool = base(), certo = pool[Math.floor(Math.random() * pool.length)];
    const ops = sorteia([certo, ...sorteia(pool.filter(n => n !== certo)).slice(0, 3)]);
    $('#soF').innerHTML = img(certo, 'sil'); $('#soO').innerHTML = ops.map(n => `<button class="btn sm" translate="no">${esc(n)}</button>`).join('');
    $('#soO').onclick = e => { const b = e.target.closest('button'); if (!b || $('#soO').dataset.trava) return; $('#soO').dataset.trava = 1;
      const ok = b.textContent === certo; $('#soF img').classList.remove('sil');
      [...$('#soO').children].forEach(x => x.classList.add(x.textContent === certo ? 'certo' : x === b ? 'errado' : 'apaga'));
      seq = ok ? seq + 1 : 0; $('#soS').textContent = seq; if (seq > (rec.sombra || 0)) { rec.sombra = seq; salvaRec(); $('#soR').textContent = seq; }
      prox = setTimeout(() => { delete $('#soO').dataset.trava; rodada(); }, ok ? 1100 : 1900); }; };
  rodada();
  para = () => clearTimeout(prox);
}

const JOGOS = {blocos, minado, memoria, sombra};
function abreJogo(j) { para(); para = () => {}; jogo = JOGOS[j] ? j : 'blocos'; localStorage.setItem('orbe-jogo', jogo);
  el.querySelectorAll('.es-abas [data-j]').forEach(b => b.setAttribute('aria-selected', b.dataset.j === jogo)); JOGOS[jogo](); }
el.querySelector('.es-abas').onclick = e => { const b = e.target.closest('[data-j]'); if (b) abreJogo(b.dataset.j); };

let rodando = false, t0 = 0;
const relogio = () => { const s = Math.floor((Date.now() - t0) / 1000), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('#esT').textContent = t; $('#esPT').textContent = t; };
function mostra(v) {
  if (v === rodando) return; rodando = v;
  if (v) { t0 = Date.now(); el.hidden = false; pill.hidden = true; document.body.classList.add('esperando'); abreJogo(jogo); }
  else { para(); para = () => {}; el.hidden = true; pill.hidden = true; document.body.classList.remove('esperando'); }
}
/* minimizar para o jogo; voltar começa uma partida nova do mesmo jogo */
$('#esMin').onclick = $('#esSom').onclick = () => { para(); para = () => {}; el.hidden = true; pill.hidden = false; };
pill.onclick = () => { pill.hidden = true; el.hidden = false; abreJogo(jogo); };
$('#esCancela').onclick = () => enviar('', '/cancelsearch');
addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') { $('#esMin').click(); return; } if (jogo === 'blocos' && blocosTecla) blocosTecla(e); });
setInterval(() => { const quer = !!buscando && !(salaAtiva && B[salaAtiva] && !B[salaAtiva].fim); if (quer !== rodando) mostra(quer); if (rodando) relogio(); }, 400);
})();

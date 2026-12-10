/* Tema "Manteiga": abertura em retícula que vira amarelo + seções que sobem ao rolar */
(() => {
  /* aparelho e tamanho: html[data-aparelho=celular|tablet|pc] e html[data-tela=p|m|g|xg] */
  const H0 = document.documentElement, UA = navigator.userAgent;
  const ehTablet = /iPad|Tablet/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) || (/Android/i.test(UA) && !/Mobi/i.test(UA));
  const ehCel = !ehTablet && (navigator.userAgentData ? navigator.userAgentData.mobile : /Mobi|iPhone|Android/i.test(UA));
  const mede = () => {
    const w = innerWidth, toque = matchMedia('(pointer: coarse)').matches;
    H0.dataset.aparelho = ehCel || (toque && w < 600) ? 'celular' : ehTablet || (toque && w < 1280) ? 'tablet' : 'pc';
    H0.dataset.tela = w < 600 ? 'p' : w < 1024 ? 'm' : w < 1440 ? 'g' : 'xg';
    H0.style.setProperty('--vh', innerHeight / 100 + 'px');
  };
  mede(); addEventListener('resize', mede, {passive: true}); addEventListener('orientationchange', mede);

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = () => document.documentElement.classList.contains('lite');

  /* abertura: bolinhas coloridas crescem do centro e derretem no amarelo (uma vez por sessão) */
  if (!calmo && !lite() && !sessionStorage.getItem('orbe-abertura')) {
    sessionStorage.setItem('orbe-abertura', '1');
    const cv = document.createElement('canvas'); cv.id = 'abertura'; document.documentElement.append(cv);
    const cx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr; cv.style.width = '100%'; cv.style.height = '100%';
    const passo = (innerWidth < 600 ? 44 : 34) * dpr, cores = ['#ff5fa2', '#6fd3ff', '#b9f53c', '#ffb347', '#a98bff'], mx = W / 2, my = H / 2, dmax = Math.hypot(mx, my);
    const pts = [];
    for (let y = -passo; y < H + passo; y += passo * .7071) for (let x = -passo; x < W + passo; x += passo) {
      const ox = (Math.round(y / (passo * .7071)) % 2) * passo / 2; pts.push([x + ox, y, Math.hypot(x + ox - mx, y - my) / dmax, cores[(pts.length * 7) % cores.length]]);
    }
    const t0 = performance.now(), ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
    (function q(t) {
      const s = (t - t0) / 1000;
      cx.fillStyle = '#121212'; cx.fillRect(0, 0, W, H);
      for (const [x, y, d, c] of pts) {
        const a = ease((s - d * .35) / .45), b = ease((s - .45 - d * .45) / .5);
        const r = passo * (.18 * a + .62 * b); if (r <= 0) continue;
        cx.fillStyle = b > .05 ? '#ffd60a' : c; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
      }
      cv.style.opacity = s < 1.35 ? 1 : Math.max(0, 1 - (s - 1.35) / .35);
      if (s < 1.75) requestAnimationFrame(q); else cv.remove();
    })(t0);
  }

  /* barra de cima: indicador amarelo que desliza até a aba sob o mouse e volta para a ativa */
  const barra = () => {
    const nav = document.querySelector('.top nav'); if (!nav || nav.querySelector('.ind')) return;
    const ind = document.createElement('span'); ind.className = 'ind'; nav.prepend(ind);
    const vai = el => { if (!el || matchMedia('(max-width:760px)').matches) { ind.style.opacity = 0; nav.querySelectorAll('.nl.sob').forEach(n => n.classList.remove('sob')); return; } const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect(); ind.style.opacity = 1; ind.style.width = a.width + 'px'; ind.style.height = a.height + 'px'; ind.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`; nav.querySelectorAll('.nl').forEach(n => n.classList.toggle('sob', n === el)); };
    const ativa = () => nav.querySelector('.nl.on');
    nav.addEventListener('pointerover', e => { const n = e.target.closest('.nl'); if (n) { nav.classList.add('passando'); vai(n); } });
    nav.addEventListener('pointerleave', () => { nav.classList.remove('passando'); vai(ativa()); });
    new MutationObserver(() => { if (!nav.classList.contains('passando')) vai(ativa()); }).observe(nav, {subtree: true, attributes: true, attributeFilter: ['class']});
    addEventListener('resize', () => vai(ativa())); vai(ativa());
    [...nav.children].forEach((c, i) => c.style.setProperty('--i', i));
    let eraMini = null; const top = nav.parentElement;
    const rola = () => { const m = scrollY > 40; if (m === eraMini) return; eraMini = m; top.classList.toggle('mini', m); if (!m) top.classList.remove('aberto'); clearTimeout(top._t); top._t = setTimeout(() => vai(ativa()), 600); };
    /* ao carregar, o conteúdo sai de dentro da pokébola */
    top.classList.add('mini'); setTimeout(rola, 150);
    addEventListener('scroll', rola, {passive: true});
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', barra) : barra();

  /* site sempre na cor do tema do usuário; só o banner do Início é amarelo (CSS) */
  document.documentElement.classList.add('rolou');

  const fino = matchMedia('(pointer: fine)').matches;

  /* rolagem suave, como embaixo d'água: a roda define o alvo e a página desliza até ele */
  if (fino && !calmo) {
    let alvo = scrollY, atual = scrollY, rodando = false, eu = false;
    const rolavel = el => { for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) { const o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true; } return false; };
    const passo = () => { atual += (alvo - atual) * .07; if (Math.abs(alvo - atual) < .5) { atual = alvo; rodando = false; } eu = true; scrollTo({top: atual, behavior: 'instant'}); if (rodando) requestAnimationFrame(passo); };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || lite() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || rolavel(e.target) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (!rodando) alvo = atual = scrollY;
      alvo = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, alvo + d));
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    }, {passive: false});
    addEventListener('scroll', () => { if (eu) { eu = false; return; } if (!rodando) alvo = atual = scrollY; }, {passive: true});
  }

  /* lupa de vidro: aparece só em cima de objetos; aí o cursor some e fica um ponto */
  /* lupa só no site; na Arena (batalha) fica o cursor amarelo */
  if (fino && !/jogar\.html$/.test(location.pathname)) {
    const lupa = document.createElement('div'); lupa.id = 'lupa';
    /* filtro de zoom sutil (1.25x), um canal só: sem franja colorida no texto; a cor fica só no anel da borda (CSS) */
    (() => {
      const T = 100, N = T, c = document.createElement('canvas'); c.width = c.height = N;
      const cx = c.getContext('2d'), im = cx.createImageData(N, N), d = im.data, R = N / 2, bz = 12;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * N + x) * 4;
        let vx = px / R, vy = py / R;
        if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = 1 + .8 * t * t; vx *= e; vy *= e; }
        if (r >= R) { vx = 0; vy = 0; }
        d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
      cx.putImageData(im, 0, 0);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lupaZoom" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/>
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${T * (1 - 1 / 1.6)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
      const poeSvg = () => document.body.insertAdjacentHTML('beforeend', svg);
      document.body ? poeSvg() : addEventListener('DOMContentLoaded', poeSvg);
    })();
    const ponto = document.createElement('div'); ponto.id = 'ponto';
    const poe = () => { document.body.append(lupa, ponto); };
    document.body ? poe() : addEventListener('DOMContentLoaded', poe);
    /* a lupa aparece só enquanto segura Shift */
    let mx = -200, my = -200, texto = false, shift = false, parado = false, dentro = false, tm = 0;
    const H = document.documentElement;
    /* o ponto cresce suave até virar a lupa (escala animada por JS: o vidro repinta a cada quadro) */
    let ls = .22, alvo = .22, anim = 0;
    const pinta = () => { lupa.style.transform = `translate(${Math.round(mx)}px,${Math.round(my)}px) scale(${ls.toFixed(3)})`; };
    const passo = () => { ls += (alvo - ls) * .14; if (Math.abs(alvo - ls) < .004) ls = alvo; lupa.style.display = alvo > .5 || ls > .25 ? 'block' : 'none'; if (ls > .32) ponto.style.setProperty('opacity', '0', 'important'); else ponto.style.removeProperty('opacity'); pinta(); anim = ls !== alvo ? requestAnimationFrame(passo) : 0; };
    const mostra = () => { const on = dentro && !lite() && !H.classList.contains('sem-lente') && !texto && (shift || parado); lupa.classList.toggle('on', on); alvo = on ? 1 : .22; if (!anim) anim = requestAnimationFrame(passo); pinta(); const sem = lite() || H.classList.contains('sem-lente'); ponto.classList.toggle('on', dentro && !texto && !sem); H.classList.toggle('lupa-on', dentro && !texto && !sem); };
    addEventListener('orbe-cfg', mostra); addEventListener('orbe-liquido', mostra);
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; dentro = true; shift = e.shiftKey;
      texto = !!(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'));
      ponto.style.transform = `translate(${mx}px,${my}px)`;
      mostra();
    }, {passive: true});
    addEventListener('pointerdown', () => { parado = false; clearTimeout(tm); mostra(); }, {passive: true});
    addEventListener('wheel', () => { parado = false; clearTimeout(tm); mostra(); }, {passive: true});
    addEventListener('keydown', e => { if (e.key === 'Shift' && !shift) { shift = true; mostra(); } });
    addEventListener('keyup', e => { if (e.key === 'Shift') { shift = false; mostra(); } });
    addEventListener('blur', () => { shift = false; mostra(); });
    document.addEventListener('pointerleave', () => { dentro = false; clearTimeout(tm); mostra(); });
  }

  /* seções sobem ao entrar na tela */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
  const marca = () => { if (!io || calmo) return; document.querySelectorAll('.sec-h,.lista>*,.tb-lista>*,.graf,.amea,.fim-grande,.grid2>*,.doc').forEach(el => { if (el.dataset.sobe) return; el.dataset.sobe = '1'; el.classList.add('sobe'); io.observe(el); }); };
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.body, {childList: true, subtree: true});
  addEventListener('DOMContentLoaded', marca); marca();
})();

/* botão "Abrir a Arena": vidro líquido forte, com muita distorção e borda que separa vermelho e azul */
(() => {
  const S = 70; /* força da distorção em px */
  const monta = () => {
    const btn = document.querySelector('.arena-vidro'); if (!btn) return;
    const W = Math.round(btn.offsetWidth), Hh = Math.round(btn.offsetHeight); if (!W || !Hh || btn.dataset.tam === W + 'x' + Hh) return;
    btn.dataset.tam = W + 'x' + Hh;
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'), im = g.createImageData(W, Hh), d = im.data;
    const r = Hh / 2, B = r * .95, mx = W / 2, my = Hh / 2;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const cx = Math.min(Math.max(x + .5, r), W - r), vx = x + .5 - cx, vy = y + .5 - my, dist = Math.hypot(vx, vy) || 1e-6, e = r - dist;
      let dx = -(x + .5 - mx) / W * .35, dy = -(y + .5 - my) / Hh * .35; /* lupa geral */
      if (e < B) { const a = Math.pow(1 - Math.max(e, 0) / B, 2.2); dx -= vx / dist * a * .9; dy -= vy / dist * a * .9; } /* borda dobra forte */
      const i = (y * W + x) * 4; d[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127; d[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const canal = (n, s, m) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${m} 0 0 0 1 0" result="${n}"/>`;
    const svg = `<svg id="arenaVidroSvg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="arenaVidro" x="0" y="0" width="${W}" height="${Hh}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${c.toDataURL()}" x="0" y="0" width="${W}" height="${Hh}" preserveAspectRatio="none" result="m"/>
      ${canal('r', S * 1.025, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0')}${canal('g', S, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0')}${canal('b', S * .975, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0')}
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="cor"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${S}" xChannelSelector="R" yChannelSelector="G" result="liso"/><feComposite in="cor" in2="liso" operator="arithmetic" k1="0" k2=".45" k3=".55" k4="0"/></filter></svg>`;
    document.getElementById('arenaVidroSvg')?.remove(); document.body.insertAdjacentHTML('beforeend', svg);
    btn.style.backdropFilter = btn.style.webkitBackdropFilter = 'none'; void btn.offsetWidth; btn.style.backdropFilter = btn.style.webkitBackdropFilter = '';
  };
  new MutationObserver(monta).observe(document.documentElement, {childList: true, subtree: true});
  addEventListener('resize', () => { const b = document.querySelector('.arena-vidro'); if (b) delete b.dataset.tam; monta(); });
  addEventListener('load', monta); monta();
})();

/* retícula do banner: conforme rola, os pontos crescem e sobem pelo amarelo */
(() => {
  let pend = false;
  const upd = () => { pend = false; const b = document.querySelector('.banner'); if (!b) return;
    const r = Math.min(1, Math.max(0, scrollY / Math.max(200, b.offsetHeight * .8)));
    b.style.setProperty('--rol', r.toFixed(3)); };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(upd); } }, {passive: true});
  addEventListener('DOMContentLoaded', upd); addEventListener('hashchange', () => setTimeout(upd, 50));
})();

/* ponto do mouse: lente de vidro de verdade (refrata o fundo), não imagem parada */
(() => {
  const T = 22, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), d = im.data, R = T / 2, bz = 9;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * T + x) * 4;
    let vx = 0, vy = 0;
    if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = Math.sin(t * Math.PI) * 1.0; vx = -px / r * e; vy = -py / r * e; } /* só a borda dobra; o meio fica igual */
    if (r >= R) { vx = 0; vy = 0; }
    d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pontoVidro" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${T * 1.1}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  const poe = () => document.body.insertAdjacentHTML('beforeend', svg);
  document.body ? poe() : addEventListener('DOMContentLoaded', poe);
})();

/* botão "sair" do modo vídeo: mesma lente da lupa (zoom 1.6x + borda dobrada), no tamanho dele */
(() => {
  const T = 56, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), im = g.createImageData(T, T), d = im.data, R = T / 2, bz = 8;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * T + x) * 4;
    let vx = px / R, vy = py / R;
    if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = 1 + .8 * t * t; vx *= e; vy *= e; }
    if (r >= R) { vx = 0; vy = 0; }
    d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const svg = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="sairVidro" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${T * (1 - 1 / 1.6)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  const poe = () => document.body.insertAdjacentHTML('beforeend', svg);
  document.body ? poe() : addEventListener('DOMContentLoaded', poe);
})();

/* pokébola da barra: fechada (ao rolar) vira botão que abre um menu vertical com o básico */
(() => {
  const ini = () => {
    const top = document.querySelector('.top'), logo = top && top.querySelector('.logo'); if (!logo || !top.querySelector('.orb-logo')) return;
    const pc = () => matchMedia('(min-width:761px)').matches;
    const m = document.createElement('div'); m.className = 'pk-menu'; m.id = 'pk-menu'; m.hidden = true; m.setAttribute('role', 'menu');
    const itens = [...top.querySelectorAll('nav > a.nl')].map(a => `<a role="menuitem" href="${a.getAttribute('href')}" data-r="${a.dataset.r || ''}">${a.innerHTML}</a>`).join('');
    m.innerHTML = itens + '<button role="menuitem" data-cfg><i class="ti ti-settings"></i>Configurações</button>';
    top.append(m);
    const abre = v => { top.classList.toggle('aberto', v); m.hidden = !v; logo.setAttribute('aria-expanded', String(v));
      if (v) { const r = (location.hash.slice(1) || 'inicio').split('/')[0]; m.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.r === r)); } };
    logo.addEventListener('click', e => { if (!top.classList.contains('mini') || !pc()) return; e.preventDefault(); e.stopPropagation(); abre(m.hidden); });
    m.addEventListener('click', e => { if (e.target.closest('a,button')) abre(false); });
    document.addEventListener('click', e => { if (!m.hidden && !m.contains(e.target)) abre(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) abre(false); });
    new MutationObserver(() => { if (!top.classList.contains('mini') && !m.hidden) abre(false); }).observe(top, {attributes: true, attributeFilter: ['class']});
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ini) : ini();
})();

/* engrenagem: configurações do site (alto desempenho, tema, lente do mouse, sons) */
(() => {
  const H = document.documentElement, L = localStorage;
  const temaAtual = () => L.getItem('orbe-tema') || 'auto';
  const aplicaTema = t => { if (t === 'auto') delete H.dataset.theme; else H.dataset.theme = t; L.setItem('orbe-tema', t); };
  const ini = () => {
    if (!document.querySelector('[data-cfg],#cfg-b')) return;
    const p = document.createElement('div'); p.className = 'cfg'; p.id = 'cfg'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Configurações');
    const fino = matchMedia('(pointer:fine)').matches;
    const linha = (k, t, s) => `<button class="cfg-l" role="switch" data-k="${k}"><span><b>${t}</b><small>${s}</small></span><i class="cfg-sw"></i></button>`;
    p.innerHTML = `<div class="cfg-h"><b><i class="ti ti-settings"></i>Configurações</b><button class="cfg-x" aria-label="Fechar"><i class="ti ti-x"></i></button></div>
      ${linha('desemp', 'Alto desempenho', 'Desliga o vidro líquido, a lente do mouse e as animações pesadas. Bom para notebook ou celular mais simples.')}
      <div class="cfg-t"><b>Tema</b><small>Automático segue o claro/escuro do aparelho.</small></div>
      <div class="cfg-seg" role="radiogroup" aria-label="Tema"><button role="radio" data-tema="auto"><i class="ti ti-device-desktop"></i>Automático</button><button role="radio" data-tema="light"><i class="ti ti-sun"></i>Claro</button><button role="radio" data-tema="dark"><i class="ti ti-moon"></i>Escuro</button></div>
      ${fino ? linha('lente', 'Lente do mouse', 'O ponto de vidro no lugar do cursor e a lupa segurando Shift.') : ''}
      ${linha('som', 'Sons dos botões', 'O “bloop” ao apertar os botões de vidro.')}`;
    document.body.append(p);
    const estado = { desemp: () => !(window.Liquido && Liquido.ligado()), lente: () => L.getItem('orbe-lente') !== '0', som: () => L.getItem('orbe-som') !== '0' };
    const pinta = () => {
      p.querySelectorAll('.cfg-l').forEach(b => b.setAttribute('aria-checked', String(estado[b.dataset.k]())));
      p.querySelectorAll('[data-tema]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.tema === temaAtual())));
      const ln = p.querySelector('[data-k=lente]'); if (ln) ln.classList.toggle('apagado', estado.desemp());
    };
    let ancora = null;
    const posiciona = () => {
      const r = ancora && ancora.getBoundingClientRect(), w = Math.min(360, innerWidth - 24);
      p.style.width = w + 'px';
      if (r && r.width && r.bottom > 0) { p.style.top = (r.bottom + 12) + 'px'; p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px'; }
      else { p.style.top = '84px'; p.style.left = ((innerWidth - w) / 2) + 'px'; }
    };
    const abre = (v, a) => { if (v) { ancora = a; pinta(); posiciona(); } p.hidden = !v; const g = document.getElementById('cfg-b'); if (g) g.setAttribute('aria-expanded', String(v)); };
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('#cfg-b,[data-cfg]');
      if (t) { e.preventDefault(); const g = document.getElementById('cfg-b'); abre(p.hidden, t.id === 'cfg-b' ? t : (g && g.getBoundingClientRect().width && !document.querySelector('.top.mini') ? g : null)); document.querySelectorAll('.menu').forEach(x => x.classList.add('hide')); return; }
      if (!p.hidden && !p.contains(e.target)) abre(false);
    }, true);
    p.addEventListener('click', e => {
      if (e.target.closest('.cfg-x')) return abre(false);
      const b = e.target.closest('.cfg-l'), tm = e.target.closest('[data-tema]');
      if (tm) aplicaTema(tm.dataset.tema);
      if (b) {
        const k = b.dataset.k;
        if (k === 'desemp') window.Liquido && Liquido.define(!Liquido.ligado());
        if (k === 'lente') { const on = !estado.lente(); L.setItem('orbe-lente', on ? '1' : '0'); H.classList.toggle('sem-lente', !on); }
        if (k === 'som') L.setItem('orbe-som', estado.som() ? '0' : '1');
        dispatchEvent(new Event('orbe-cfg'));
      }
      pinta();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !p.hidden) abre(false); });
    addEventListener('resize', () => { if (!p.hidden) posiciona(); });
    addEventListener('orbe-liquido', pinta);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ini) : ini();
})();

/* botões viram vidro líquido de verdade (lente que refrata o fundo) e o brilho segue o mouse */
(() => {
  const marca = () => document.querySelectorAll('#view :is(.btn,.btn-liq):not(.jogar):not(.a):not([data-liq])').forEach(b => b.setAttribute('data-liq', '999'));
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.documentElement, {childList: true, subtree: true});
  setInterval(marca, 1500); marca();
  addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn,.btn-liq'); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    b.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, {passive: true});
})();

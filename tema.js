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
    const vai = el => { if (!el || matchMedia('(max-width:760px)').matches) { ind.style.opacity = 0; return; } const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect(); ind.style.opacity = 1; ind.style.width = a.width + 'px'; ind.style.height = a.height + 'px'; ind.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`; nav.querySelectorAll('.nl').forEach(n => n.classList.toggle('sob', n === el)); };
    const ativa = () => nav.querySelector('.nl.on');
    nav.addEventListener('pointerover', e => { const n = e.target.closest('.nl'); if (n) { nav.classList.add('passando'); vai(n); } });
    nav.addEventListener('pointerleave', () => { nav.classList.remove('passando'); vai(ativa()); });
    new MutationObserver(() => { if (!nav.classList.contains('passando')) vai(ativa()); }).observe(nav, {subtree: true, attributes: true, attributeFilter: ['class']});
    addEventListener('resize', () => vai(ativa())); vai(ativa());
    addEventListener('scroll', () => nav.parentElement.classList.toggle('mini', scrollY > 40), {passive: true});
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
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${T * (1 - 1 / 1.25)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
      const poeSvg = () => document.body.insertAdjacentHTML('beforeend', svg);
      document.body ? poeSvg() : addEventListener('DOMContentLoaded', poeSvg);
    })();
    const ponto = document.createElement('div'); ponto.id = 'ponto';
    const poe = () => { document.body.append(lupa, ponto); };
    document.body ? poe() : addEventListener('DOMContentLoaded', poe);
    /* a lupa aparece só enquanto segura Shift */
    let mx = -200, my = -200, texto = false, shift = false, parado = false, dentro = false, tm = 0;
    const H = document.documentElement;
    const mostra = () => { const on = dentro && !lite() && !texto && (shift || parado); lupa.classList.toggle('on', on); lupa.style.transform = `translate(${Math.round(mx)}px,${Math.round(my)}px)`; ponto.classList.toggle('on', dentro && !texto); H.classList.toggle('lupa-on', dentro && !texto); };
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

/* botão "Abrir a Arena": pega fogo quando o mouse entra, com impacto na tela */
(() => {
  const liga = () => {
    const w = document.querySelector('.arena-ima'); if (!w || w.dataset.ok) return; w.dataset.ok = 1;
    const f = w.querySelector('.fogo');
    /* chamas estilo anime: língua laranja com miolo amarelo-claro, sem contorno, com brilho */
    const F = [
      ['M30 100C10 98 4 80 12 64C18 52 14 40 20 26C22 40 30 44 32 34C34 22 30 12 38 0C40 18 56 30 54 58C52 82 46 98 30 100Z', 'M30 96C20 94 18 82 22 72C26 64 26 56 30 50C32 60 40 64 40 76C40 88 36 95 30 96Z'],
      ['M32 100C14 100 6 86 12 72C18 60 30 58 28 44C26 32 16 26 22 8C30 22 46 30 50 50C54 70 50 98 32 100Z', 'M32 95C22 95 18 86 22 78C26 72 34 70 34 60C40 66 44 74 42 84C40 92 37 95 32 95Z'],
      ['M28 100C12 98 8 84 14 72C20 62 26 64 24 50C30 56 36 56 38 44C46 56 52 70 48 84C44 96 38 100 28 100ZM40 36C38 24 42 16 48 8C48 20 50 28 44 38Z', 'M30 95C22 94 20 86 24 80C28 74 32 76 34 68C40 74 42 84 38 90C36 94 34 95 30 95Z'],
      ['M30 100C14 100 8 88 12 76C16 64 24 60 22 46C30 50 34 40 30 28C42 36 52 52 50 72C48 90 42 100 30 100ZM20 30C14 22 16 14 20 6C22 16 26 22 22 32Z', 'M30 95C22 95 18 88 21 80C24 74 30 72 30 64C38 70 42 80 39 88C37 93 34 95 30 95Z']];
    let defs = '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="fgE" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb300"/><stop offset=".45" stop-color="#ff7a00"/><stop offset="1" stop-color="#ff2e00"/></linearGradient><radialGradient id="fgI" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fffdf0"/><stop offset=".55" stop-color="#fff1a8"/><stop offset="1" stop-color="#ffd23f"/></radialGradient>';
    F.forEach((p, i) => defs += `<symbol id="fg${i}" viewBox="0 0 60 100"><path fill="url(#fgE)" d="${p[0]}"/><path fill="url(#fgI)" d="${p[1]}"/></symbol>`);
    let h = defs + '</defs></svg>';
    const ch = (cls, x, w, d, dl, fl) => `<svg class="${cls}" viewBox="0 0 60 100" style="--x:${x}%;--w:${w}px;--d:${d}s;animation-delay:-${dl}s;${fl ? 'scale:-1 1' : ''}"><use href="#fg${Math.floor(Math.random() * F.length)}"/></svg>`;
    for (let i = 0; i < 9; i++) h += ch('ch base', 4 + i * 11.5, 46 + Math.random() * 22, (.16 + Math.random() * .1).toFixed(2), (Math.random() * .3).toFixed(2), Math.random() < .5);
    for (let i = 0; i < 16; i++) h += ch('ch sobe', 6 + Math.random() * 86, 30 + Math.random() * 34, (.45 + Math.random() * .3).toFixed(2), (Math.random() * .7).toFixed(2), Math.random() < .5);
    f.innerHTML = h;
    let ult = 0;
    w.addEventListener('pointerenter', () => {
      w.classList.add('chamas');
      const agora = performance.now(); if (agora - ult < 700) return; ult = agora;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const b = w.getBoundingClientRect(), o = document.createElement('div');
      o.className = 'impacto'; o.style.cssText = `--cx:${b.left + b.width / 2}px;--cy:${b.top + b.height / 2}px`;
      let x = '<b class="bola"></b><b class="onda"></b><b class="onda o2"></b>';
      for (let i = 0; i < 18; i++) { const a = Math.random() * 360, d = 120 + Math.random() * 220; x += `<b class="faisca" style="--a:${a}deg;--d:${d}px;--t:${(.5 + Math.random() * .4).toFixed(2)}s;--s:${(6 + Math.random() * 7).toFixed(1)}px"></b>`; }
      for (let i = 0; i < 9; i++) { const a = i * 40 + Math.random() * 20, d = 50 + Math.random() * 70; x += `<b class="fumaca" style="--a:${a}deg;--d:${d}px;--s:${(50 + Math.random() * 50) | 0}px"></b>`; }
      o.innerHTML = x; document.body.appendChild(o); setTimeout(() => o.remove(), 1100);
      const s = w.closest('.fim-grande'); s.classList.remove('treme'); void s.offsetWidth; s.classList.add('treme');
    });
    w.addEventListener('pointerleave', () => w.classList.remove('chamas'));
  };
  new MutationObserver(liga).observe(document.documentElement, {childList: true, subtree: true}); liga();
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

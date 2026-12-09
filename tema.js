/* Tema "Manteiga": abertura em retícula que vira amarelo + seções que sobem ao rolar */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = () => document.documentElement.classList.contains('lite');

  /* abertura: bolinhas coloridas crescem do centro e derretem no amarelo (uma vez por sessão) */
  if (!calmo && !lite() && !sessionStorage.getItem('orbe-abertura')) {
    sessionStorage.setItem('orbe-abertura', '1');
    const cv = document.createElement('canvas'); cv.id = 'abertura'; document.documentElement.append(cv);
    const cx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr; cv.style.width = '100%'; cv.style.height = '100%';
    const passo = 34 * dpr, cores = ['#ff5fa2', '#6fd3ff', '#b9f53c', '#ffb347', '#a98bff'], mx = W / 2, my = H / 2, dmax = Math.hypot(mx, my);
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

  /* rolou: fundo amarelo vira branco/preto */
  const rola = () => { const bn = document.querySelector('.banner'), lim = bn ? bn.offsetTop + bn.offsetHeight * .6 : 160; document.documentElement.classList.toggle('rolou', scrollY > lim); };
  addEventListener('scroll', rola, {passive: true}); addEventListener('DOMContentLoaded', rola);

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
    /* filtro de zoom: mapa de deslocamento linear (aumenta 1.6x no meio) com a borda curvando como vidro */
    (() => {
      const T = 135, k = 1, N = T, c = document.createElement('canvas'); c.width = c.height = N;
      const cx = c.getContext('2d'), im = cx.createImageData(N, N), d = im.data, R = N / 2, bz = 16;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const px = x + .5 - R, py = y + .5 - R, r = Math.hypot(px, py), i = (y * N + x) * 4;
        let vx = px / R, vy = py / R;
        if (r > R - bz && r < R) { const t = (r - (R - bz)) / bz, e = 1 + .9 * t * t; vx *= e; vy *= e; }
        if (r >= R) { vx = 0; vy = 0; }
        d[i] = 128 - Math.max(-1, Math.min(1, vx)) * 127; d[i + 1] = 128 - Math.max(-1, Math.min(1, vy)) * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
      cx.putImageData(im, 0, 0);
      const s = T * (1 - 1 / 1.6);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lupaZoom" x="0" y="0" width="${T}" height="${T}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${c.toDataURL()}" x="0" y="0" width="${T}" height="${T}" preserveAspectRatio="none" result="m"/>
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="dr"/><feColorMatrix in="dr" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${s * 1.03}" xChannelSelector="R" yChannelSelector="G" result="dg"/><feColorMatrix in="dg" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
        <feDisplacementMap in="SourceGraphic" in2="m" scale="${s * 1.06}" xChannelSelector="R" yChannelSelector="G" result="db"/><feColorMatrix in="db" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
        <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/></filter></svg>`;
      const poeSvg = () => document.body.insertAdjacentHTML('beforeend', svg);
      document.body ? poeSvg() : addEventListener('DOMContentLoaded', poeSvg);
    })();
    const ponto = document.createElement('div'); ponto.id = 'ponto';
    const poe = () => { document.body.append(lupa, ponto); };
    document.body ? poe() : addEventListener('DOMContentLoaded', poe);
    const OBJ = 'a,button,img,svg,canvas,h1,h2,h3,h4,p,li,label,summary,.pt,.tb,.bn-card,.mon,.pvm,.nums,.res,.tipo,.chip';
    let mx = -200, my = -200, lx = -200, ly = -200, on = false, raf = 0;
    const anda = () => { lx += (mx - lx) * (calmo ? 1 : .28); ly += (my - ly) * (calmo ? 1 : .28); lupa.style.transform = `translate(${Math.round(lx)}px,${Math.round(ly)}px) scale(${on ? 1 : .4})`; ponto.style.transform = `translate(${mx}px,${my}px)`; raf = (Math.abs(mx - lx) + Math.abs(my - ly) > .3) ? requestAnimationFrame(anda) : 0; };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      const t = e.target, texto = t.closest && t.closest('input,textarea,select,[contenteditable]');
      on = !lite();
      lupa.classList.toggle('on', on); ponto.classList.toggle('on', on && !texto); document.documentElement.classList.toggle('lupa-on', on && !texto);
      if (!raf) raf = requestAnimationFrame(anda);
    }, {passive: true});
    document.addEventListener('pointerleave', () => { on = false; lupa.classList.remove('on'); ponto.classList.remove('on'); document.documentElement.classList.remove('lupa-on'); });
  }

  /* seções sobem ao entrar na tela */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
  const marca = () => { if (!io || calmo) return; document.querySelectorAll('.sec-h,.lista>*,.tb-lista>*,.graf,.amea,.fim-grande,.grid2>*,.doc').forEach(el => { if (el.dataset.sobe) return; el.dataset.sobe = '1'; el.classList.add('sobe'); io.observe(el); }); };
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.body, {childList: true, subtree: true});
  addEventListener('DOMContentLoaded', marca); marca();
})();

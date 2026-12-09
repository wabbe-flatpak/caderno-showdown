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

  /* seções sobem ao entrar na tela */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'}) : null;
  const marca = () => { if (!io || calmo) return; document.querySelectorAll('.sec-h,.lista>*,.tb-lista>*,.graf,.amea,.fim-grande,.grid2>*,.doc').forEach(el => { if (el.dataset.sobe) return; el.dataset.sobe = '1'; el.classList.add('sobe'); io.observe(el); }); };
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marca(); }); }).observe(document.body, {childList: true, subtree: true});
  addEventListener('DOMContentLoaded', marca); marca();
})();

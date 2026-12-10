/* Arena: o campo de batalha é a cena do próprio Pokémon Showdown (sd-cena.html, num quadro isolado
   para o jQuery dele não brigar com o resto da página). Cada linha que chega do servidor vai
   para a cena, que anima com os tempos originais. Os botões, o registro e as calculadoras continuam os da Arena. */
(() => {
  const campo = document.getElementById('campo'); if (!campo) return;
  const fr = document.createElement('iframe');
  fr.className = 'sd-cena'; fr.src = 'sd-cena.html'; fr.title = 'Batalha'; fr.setAttribute('scrolling', 'no');
  campo.append(fr); campo.classList.add('sd'); window.SDCena = true;
  /* controle de som: música, efeitos e volume (salvo; a música começa desligada) */
  let a = {mus: false, sfx: true, vol: 40}; try { a = Object.assign(a, JSON.parse(localStorage.getItem('orbe-sd-audio') || '{}')); } catch (e) {}
  const bar = document.createElement('div'); bar.className = 'sd-aud'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Som da batalha');
  bar.innerHTML = `<button class="sdr-b" data-aud="mus" aria-pressed="${a.mus}" title="Música"><i class="ti ti-music${a.mus ? '' : '-off'}"></i></button><button class="sdr-b" data-aud="sfx" aria-pressed="${a.sfx}" title="Efeitos sonoros"><i class="ti ti-volume${a.sfx ? '' : '-off'}"></i></button><input type="range" min="0" max="100" value="${a.vol}" data-aud="vol" aria-label="Volume" title="Volume">`;
  campo.append(bar);
  bar.addEventListener('click', e => { const b = e.target.closest('button[data-aud]'), s = sd(); if (!b || !s) return; const k = b.dataset.aud, v = b.getAttribute('aria-pressed') !== 'true'; s.audio({[k]: v}); b.setAttribute('aria-pressed', String(v)); b.innerHTML = `<i class="ti ti-${k === 'mus' ? 'music' : 'volume'}${v ? '' : '-off'}"></i>`; });
  bar.addEventListener('input', e => { const s = sd(); if (s && e.target.dataset.aud === 'vol') s.audio({vol: +e.target.value}); });
  const LINHAS = {}; let pronto = false, mostrada = '', ladoAtual = '';
  const sd = () => pronto && fr.contentWindow && fr.contentWindow.SD;
  const mostra = sala => { const s = sd(); if (!s || !sala) return; mostrada = sala; ladoAtual = ''; s.nova(sala, LINHAS[sala] || []); acerta(); };
  const acerta = () => { const b = B[salaAtiva], s = sd(); if (s && b && b.eu && b.eu !== ladoAtual) { ladoAtual = b.eu; s.lado(b.eu); } };
  fr.addEventListener('load', () => { pronto = true; if (salaAtiva) mostra(salaAtiva); });

  const _b = batalha;
  batalha = function (sala, linhas) {
    const L = LINHAS[sala] || (LINHAS[sala] = []), novas = [];
    for (const l of linhas) { const c = l.split('|')[1]; if (!l || c === 'request' || c === undefined) continue; L.push(l); novas.push(l); }
    _b(sala, linhas);
    if (linhas.some(l => l.startsWith('|deinit'))) { delete LINHAS[sala]; if (mostrada === sala) mostrada = ''; return; }
    if (sala !== salaAtiva) return;
    if (mostrada !== sala) { mostra(sala); return; }
    const s = sd(); if (s) for (const l of novas) s.add(l);
    acerta();
  };
  const _d = desenharBatalha;
  desenharBatalha = function () { _d(); if (salaAtiva && mostrada !== salaAtiva && LINHAS[salaAtiva]) mostra(salaAtiva); acerta(); };
})();

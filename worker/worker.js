// Cloudflare Worker: repassa o login do Showdown (o servidor de login bloqueia outros sites).
// Não guarda nem registra nada: só encaminha o pedido e devolve a resposta.
const ORIGENS = ['https://wabbe-flatpak.github.io', 'http://localhost:8780', 'http://127.0.0.1:8780'];
const ALVO = 'https://play.pokemonshowdown.com/~~showdown/action.php';
const ACOES = new Set(['login', 'getassertion', 'upkeep', 'logout']);

export default {
  async fetch(req) {
    const origem = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGENS.includes(origem) ? origem : ORIGENS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Expose-Headers': 'X-Sid',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || !ORIGENS.includes(origem)) return new Response('proibido', { status: 403, headers: cors });
    const corpo = new URLSearchParams(await req.text());
    if (!ACOES.has(corpo.get('act'))) return new Response('ação inválida', { status: 400, headers: cors });
    // "Manter conectado": o navegador guarda a sessão (sid) do Showdown e a manda de volta aqui; nada fica no Worker.
    const sid = corpo.get('sid'); corpo.delete('sid');
    const cab = { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'orbe-showdown-lab' };
    if (sid && /^[\w%.-]+$/.test(sid)) cab.Cookie = 'sid=' + sid;
    const r = await fetch(ALVO, { method: 'POST', headers: cab, body: corpo.toString() });
    const novo = (r.headers.get('set-cookie') || '').match(/(?:^|[,;\s])sid=([^;,\s]+)/);
    const extra = novo && novo[1] !== 'deleted' ? { 'X-Sid': novo[1] } : {};
    return new Response(await r.text(), { status: r.status, headers: { ...cors, ...extra, 'Content-Type': 'text/plain; charset=utf-8' } });
  },
};

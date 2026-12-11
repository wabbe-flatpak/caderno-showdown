"""Busca o feed de notícias de VGC do Victory Road e salva em noticias.json (o site não consegue ler o feed direto por causa do CORS).
Roda no GitHub Actions a cada 3 horas (.github/workflows/noticias.yml)."""
import json, re, html, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

def feed(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (orbe-showdown news bot)'})
    root = ET.fromstring(urllib.request.urlopen(req, timeout=20).read())
    out = []
    for it in root.findall('./channel/item')[:12]:
        link = re.sub(r'\?utm_[^#]*', '', it.findtext('link') or '')
        txt = html.unescape(re.sub(r'<[^>]+>', ' ', it.findtext('description') or ''))
        txt = re.sub(r'\s+', ' ', re.sub(r'The post .* appeared first on .*$', '', txt)).strip()
        out.append({'t': html.unescape(it.findtext('title') or '').strip(), 'l': link,
                    'd': int(parsedate_to_datetime(it.findtext('pubDate')).timestamp()), 'r': txt[:400]})
    return out

dados = {'vgc': feed('https://victoryroad.pro/feed/')}
novo = json.dumps(dados, ensure_ascii=False, indent=0)
try: velho = open('noticias.json', encoding='utf-8').read()
except FileNotFoundError: velho = ''
if novo != velho:
    open('noticias.json', 'w', encoding='utf-8').write(novo)
    print('atualizado', len(dados['vgc']))
else:
    print('sem novidade')

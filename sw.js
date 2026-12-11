/* Orbe como app: guarda as páginas para abrir rápido e sem internet (rede primeiro, cópia guardada se cair). */
const CACHE = 'orbe-v2';
const BASE = ['./', 'index.html', 'jogar.html', 'perfil.html', 'sobre.html', 'tema.css', 'tema.js', 'liquido.css', 'liquido.js', 'dossie.js', 'avatares.js', 'arena-fx.js', 'arena-sd.js', 'arena-plus.js', 'espera.js', 'sd-cena.html', 'icone-192.png', 'icone-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
});
/* tocar no aviso abre (ou traz para frente) a Arena */
self.addEventListener('notificationclick', e => { e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window'}).then(ws => { const w = ws.find(x => x.url.includes('jogar.html')); return w ? w.focus() : self.clients.openWindow('jogar.html'); })); });

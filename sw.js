/* TAURA: service worker. Troque VERSAO a cada publicacao: e isso que faz o aviso "Tem versao nova" aparecer. */
const VERSAO = '2026.12.23.3';
const CACHE = 'taura-' + VERSAO;
const ARQUIVOS = ['./', 'index.html', 'app.css', 'app.js', 'base.js', 'telas.js', 'relatorio.js', 'dados.js', 'catalogo.js', 'abertura.js', 'touro.js', 'malha.js', 'touro.webp', 'forgex.webp', 'forgex-x.webp', 'archivo.woff2', 'privacidade.html', 'manifest.webmanifest', 'favicon.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('taura-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
/* Outros apps moram no mesmo endereco, e alguns apagam o cache de todo mundo quando atualizam.
   A cada abertura o TAURA confere a lista e repoe o que sumiu, pra continuar abrindo sem internet. */
const completa = async () => { const c = await caches.open(CACHE), tem = new Set((await c.keys()).map((r) => r.url)); await Promise.all(ARQUIVOS.filter((a) => !tem.has(new URL(a, self.registration.scope).href)).map((a) => c.add(new Request(a, { cache: 'reload' })).catch(() => {}))); };
self.addEventListener('message', (e) => { if (e.data === 'atualiza') self.skipWaiting(); if (e.data === 'confere') e.waitUntil(completa()); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  /* tudo do app vem do cache da versao; o que nao estiver la tenta a rede e, sem rede, cai na pagina */
  e.respondWith(caches.open(CACHE).then(async (c) => { const alvo = e.request.mode === 'navigate' && !/privacidade/.test(u.pathname) ? './' : e.request, g = await c.match(alvo, { ignoreSearch: true }); if (g) return g; try { return await fetch(e.request); } catch (x) { return (e.request.mode === 'navigate' && (await c.match('./'))) || Response.error(); } }));
});

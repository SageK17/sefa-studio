// Zet de app klaar voor gebruik zonder internet, en vraagt eigen beelden aan de open studio (die heeft de sleutel).
const VERSIE = 'sefa-e64323089cc3', SCHIL = ["app.js", "brug.js", "draai.js", "drops.css", "drops.js", "editor.css", "editor.js", "icoon-180.png", "icoon-512.png", "index.html", "kleding.js", "kwaliteit.css", "logo.js", "maker.js", "motor.css", "motor.js", "slot.css", "stijlen.js", "style.css", "telefoon.css", "vorm.js", "zoom.js", "fonts/Archivo-wdth-wght.ttf"], W = new URL(self.registration.scope).pathname;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSIE).then(c => c.addAll(SCHIL.map(u => new Request(W + u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('sefa-') && k !== VERSIE) await caches.delete(k); await self.clients.claim(); })()));
const vraag = async (wie, pad) => { const c = await self.clients.get(wie); if (!c) return new Response(null, { status: 404 }); const m = new MessageChannel(), r = await new Promise(ok => { m.port1.onmessage = e => ok(e.data); c.postMessage({ pad }, [m.port2]); setTimeout(() => ok(null), 60000); }); return r ? new Response(r.b, { headers: { 'Content-Type': r.soort, 'Cache-Control': 'no-store' } }) : new Response(null, { status: 404 }); };
const vast = async (url, zoek) => { const c = await caches.open(VERSIE), er = await c.match(url); if (er) return er; const r = await fetch(zoek || url); if (r.ok) c.put(url, r.clone()); return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; const p = decodeURIComponent(u.pathname);
  if (/^\/(beeld|film)\//.test(p) || /^\/kleding\/(e[0-9a-f]{10}|proefvorm)/.test(p)) return e.respondWith(vraag(e.clientId, p.slice(1)));
  if (p.startsWith('/kleding/')) return e.respondWith(vast(W + p.slice(1)));
  if (!p.startsWith(W)) return; const r = p.slice(W.length);
  if (r.startsWith('looks/')) return e.respondWith(vraag(e.clientId, r));
  if (e.request.mode === 'navigate') return e.respondWith(vast(W + 'index.html')); if (r !== 'sw.js') e.respondWith(vast(W + r));
});

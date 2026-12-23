// Deja la app guardada en el móvil. Los datos no pasan por aquí: van en localStorage y, si hay, en Supabase.
const CACHE = "bilbo-__VERSION__";
const ARCHIVOS = JSON.parse('__ARCHIVOS__');

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // se guarda también la versión anterior, por si hay una pantalla abierta que todavía la usa
    const viejas = (await caches.keys()).filter((k) => k.startsWith("bilbo-") && k !== CACHE);
    await Promise.all(viejas.slice(0, -1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") { e.respondWith(pagina(e.request)); return; }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
// La página, de internet si contesta pronto; si no, la guardada.
async function pagina(req) {
  const guardada = () => caches.open(CACHE).then((c) => c.match("./"));
  try {
    const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, 2500))]);
    return r.ok ? r : (await guardada()) || r;
  } catch { return (await guardada()) || fetch(req); }
}

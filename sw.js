// Funciona sin internet. Las actualizaciones NO interrumpen una partida:
//  - la app nunca se actualiza sola; la página muestra el aviso «Actualizar a la última versión»
//  - al aceptar, la página le manda "ACTUALIZAR" a este archivo, que vuelve a descargar todo y recarga.
const VERSION = "loteria-v4";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
});

self.addEventListener("message", e => {
  if (e.data !== "ACTUALIZAR") return;
  const origen = e.source;
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(ARCHIVOS.map(a => fetch(a, { cache: "reload" }).then(r => r.ok && c.put(a, r)).catch(() => {}))))
      .then(() => origen && origen.postMessage("LISTO"))
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.pathname.endsWith("/version.json")) return;          // siempre directo a internet
  if (u.pathname.includes("/musica/") || e.request.headers.has("range")) return;   // la música va directo (son archivos grandes y por partes)
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const permitido = u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
      if (permitido && res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
      return res;
    }).catch(() => caches.match("./index.html")))
  );
});

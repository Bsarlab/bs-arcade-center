// BS arcade center : petit service qui permet d'installer le site comme une appli.
// Il va toujours chercher la dernière version sur internet, et ne sert la copie
// gardée sur l'appareil que si la connexion est coupée. Rien à régler.
const CACHE = "bs-arcade-v6";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "index.html", "classique.html"])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  // Seulement les pages du site : pas les vidéos, pas l'admin, pas Supabase ni les autres sites
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range") || /\.(mp4|webm)$/i.test(u.pathname) || /admin\.html$/.test(u.pathname)) return;
  // site.json est demandé avec un numéro différent à chaque visite : on n'en garde qu'une copie
  const cle = /site\.json$/.test(u.pathname) ? u.origin + u.pathname : r;
  // Pages, scripts et styles : toujours vérifiés auprès du serveur (l'appli de l'écran d'accueil n'a pas de bouton recharger)
  const frais = r.mode === "navigate" || /\.(html?|js|css|json|webmanifest)$/i.test(u.pathname) || u.pathname.endsWith("/");
  const requete = !frais ? fetch(r) : r.mode === "navigate" ? fetch(r.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(r, { cache: "no-cache" });
  e.respondWith(
    requete.then((rep) => {
      if (rep.ok && rep.type === "basic") { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(cle, copie)).catch(() => {}); }
      return rep;
    }).catch(() => caches.match(cle).then((c) => c || (r.mode !== "navigate" ? undefined
      // seule la galaxie a le droit de s'afficher hors connexion à la place d'une autre page : sinon, on le dit clairement
      : u.pathname === "/" || /index\.html$/.test(u.pathname) ? caches.match("index.html") : horsLigne())))
  );
});

// Page affichée quand le site est injoignable (réseau coupé, ou réseau d'entreprise qui bloque le site)
function horsLigne() {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Site injoignable</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#02030A;color:#EEF1FB;font:16px/1.5 system-ui,sans-serif;padding:24px;text-align:center}
h1{font:500 30px/1.1 Georgia,serif;margin:0 0 10px}p{color:#9EA6C4;max-width:36ch;margin:0 auto 20px}button{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#F2CF8A;color:#1A1207;font-weight:800;font-size:15px;cursor:pointer}</style></head>
<body><div><h1>Le site ne répond pas</h1><p>La connexion à baptsrlbt.fr a échoué. Si tu es sur un réseau d'entreprise ou d'école, il bloque peut-être le site : essaie en 4G ou sur un autre Wi-Fi.</p><button onclick="location.reload()">Réessayer</button></div></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// Notification de CHRONOS quand une image est prête : un clic rouvre l'espace
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => /moi\.html|chronos\.html/.test(x.url));
    return c ? c.focus() : self.clients.openWindow("moi.html#outils/chronos");
  }));
});

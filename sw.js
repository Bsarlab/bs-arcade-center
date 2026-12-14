// BS arcade center : petit service qui permet d'installer le site comme une appli.
// Il va toujours chercher la dernière version sur internet, et ne sert la copie
// gardée sur l'appareil que si la connexion est coupée. Rien à régler.
const CACHE = "bs-arcade-v5";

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
    }).catch(() => caches.match(cle).then((c) => c || (r.mode !== "navigate" ? undefined : caches.match(r.destination === "iframe" ? "classique.html" : "index.html"))))
  );
});

// Notification de CHRONOS quand une image est prête : un clic rouvre l'espace
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    const c = l.find((x) => /moi\.html|chronos\.html/.test(x.url));
    return c ? c.focus() : self.clients.openWindow("moi.html#outils/chronos");
  }));
});

// Mouvements au défilement, partagés par le site, Mon espace et l'admin.
// - les grands blocs arrivent du bas en se redressant, puis s'éloignent en douceur en sortant par le haut ;
// - visuels et titres en relief (parallaxe), chaque couche à sa vitesse ;
// - dans les grilles, les colonnes glissent à des vitesses différentes et la grille « plie » avec la vitesse du défilement ;
// - apparitions en cascade pour les blocs qui n'en avaient pas ;
// - une barre de progression, et la vitesse transmise au ciel 3D.
// Réglages : window.BS_DEFILEMENT = { racine, sections, parallaxe, grilles, reveler } avant ce script.
(() => {
  const C = Object.assign({ racine: "", sections: "", parallaxe: "", grilles: "", reveler: "", barre: true }, window.BS_DEFILEMENT || {});
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tactile = matchMedia("(hover: none)").matches;

  const style = document.createElement("style");
  style.textContent = `
    .dfl-s { transform-origin: 50% 0%; will-change: transform, opacity;
      transform: perspective(1600px) translate3d(0, calc(var(--dfl-e, 0) * 70px - var(--dfl-x, 0) * 40px), 0) rotateX(calc(var(--dfl-e, 0) * 8deg)) scale(calc(1 - var(--dfl-e, 0) * .05 - var(--dfl-x, 0) * .05));
      opacity: calc(1 - var(--dfl-e, 0) * .55 - var(--dfl-x, 0) * .5); }
    .dfl-p { translate: 0 calc(var(--dfl-p, 0) * var(--dfl-f, -46px)); will-change: translate; }
    .dfl-g { transform: skewY(calc(var(--dfl-v, 0) * .045deg)); transition: transform .5s cubic-bezier(.2,.8,.2,1); }
    .dfl-g > * { translate: 0 calc(var(--dfl-c, 0) * var(--dfl-p, 0) * 26px); }
    .dfl-r { opacity: 0; transform: perspective(1000px) translateY(46px) rotateX(14deg) scale(.96); filter: blur(5px); transform-origin: 50% 100%;
      transition: opacity .9s ease, transform 1.1s cubic-bezier(.16,1,.3,1), filter .9s ease; transition-delay: calc(var(--dfl-i, 0) * 75ms); }
    .dfl-r.dfl-vu { opacity: 1; transform: none; filter: none; }
    .dfl-barre { position: fixed; z-index: 9995; left: 0; top: 0; height: 2px; width: 100%; transform-origin: 0 50%; transform: scaleX(0); pointer-events: none;
      background: linear-gradient(90deg, #8FD3E0, #D9B26F 60%, #E9795A); box-shadow: 0 0 12px rgba(217,178,111,.6); }
  `;
  document.head.appendChild(style);

  const racine = () => (C.racine ? document.querySelector(C.racine) : null);
  let barre = null;
  if (C.barre) { barre = document.createElement("div"); barre.className = "dfl-barre"; barre.setAttribute("aria-hidden", "true"); document.body.appendChild(barre); }

  // apparitions en cascade
  const io = "IntersectionObserver" in window ? new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("dfl-vu"); io.unobserve(e.target); } }), { root: racine(), rootMargin: "0px 0px -8% 0px", threshold: .08 }) : null;

  let sections = [], parallaxe = [], grilles = [];
  function marquer() {
    if (C.sections) sections = [...document.querySelectorAll(C.sections)].filter((el) => !el.closest("[hidden]"));
    sections.forEach((el) => el.classList.add("dfl-s"));
    if (C.parallaxe) parallaxe = [...document.querySelectorAll(C.parallaxe)];
    parallaxe.forEach((el, i) => { if (!el.classList.contains("dfl-p")) { el.classList.add("dfl-p"); el.style.setProperty("--dfl-f", (i % 3 === 0 ? -60 : i % 3 === 1 ? -34 : -48) + "px"); } });
    if (C.grilles && !tactile) grilles = [...document.querySelectorAll(C.grilles)];
    grilles.forEach((g) => g.classList.add("dfl-g"));
    if (C.reveler && io) document.querySelectorAll(C.reveler).forEach((el) => {
      if (el.classList.contains("dfl-r")) return;
      const freres = el.parentElement ? [...el.parentElement.children].filter((x) => x.matches(C.reveler)) : [el];
      el.style.setProperty("--dfl-i", Math.min(8, Math.max(0, freres.indexOf(el))));
      el.classList.add("dfl-r"); io.observe(el);
    });
    planifier();
  }
  let attente = null;
  new MutationObserver(() => { clearTimeout(attente); attente = setTimeout(marquer, 120); }).observe(document.body, { childList: true, subtree: true });

  // calcul à chaque image pendant le défilement
  let prevu = false, dernierY = null, vitesse = 0;
  function planifier() { if (!prevu) { prevu = true; requestAnimationFrame(calculer); } }
  function calculer() {
    prevu = false;
    const r = racine(), vh = r ? r.clientHeight : innerHeight, haut = r ? r.getBoundingClientRect().top : 0;
    const y = r ? r.scrollTop : scrollY, max = (r ? r.scrollHeight : document.documentElement.scrollHeight) - vh;
    if (dernierY !== null) vitesse += (Math.max(-60, Math.min(60, y - dernierY)) - vitesse) * .35;
    dernierY = y;
    // lectures d'abord, écritures ensuite
    const mesS = sections.map((el) => el.getBoundingClientRect());
    const mesP = parallaxe.map((el) => el.getBoundingClientRect());
    const mesG = grilles.map((g) => [g.getBoundingClientRect(), [...g.children].map((c) => c.offsetLeft)]);
    sections.forEach((el, i) => {
      const b = mesS[i]; if (!b.height) return;
      const top = b.top - haut, bas = b.bottom - haut;
      // près du bas de la page, les derniers blocs ne peuvent plus monter : ils se posent quand même
      const e = Math.max(0, Math.min(1, (top - vh * .62) / (vh * .38), Math.max(0, max - y) / (vh * .38)));
      const x = Math.max(0, Math.min(1, (vh * .3 - bas) / (vh * .3)));
      el.style.setProperty("--dfl-e", e.toFixed(3)); el.style.setProperty("--dfl-x", x.toFixed(3));
    });
    parallaxe.forEach((el, i) => { const b = mesP[i]; if (!b.height) return; const p = ((b.top + b.height / 2 - haut) - vh / 2) / vh; el.style.setProperty("--dfl-p", Math.max(-1.2, Math.min(1.2, p)).toFixed(3)); });
    grilles.forEach((g, i) => {
      const [b, lefts] = mesG[i]; if (!b.height) return;
      const p = ((b.top + b.height / 2 - haut) - vh / 2) / vh;
      g.style.setProperty("--dfl-p", Math.max(-1, Math.min(1, p)).toFixed(3));
      g.style.setProperty("--dfl-v", vitesse.toFixed(2));
      const cols = [...new Set(lefts)].sort((a, c) => a - c);
      [...g.children].forEach((c, k) => { const col = cols.indexOf(lefts[k]); c.style.setProperty("--dfl-c", cols.length > 1 ? (col % 2 ? 1 : -.6) : 0); });
    });
    if (barre) barre.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    window.dispatchEvent(new CustomEvent("bs-defilement", { detail: { y, vitesse, progres: max > 0 ? y / max : 0 } }));
    if (Math.abs(vitesse) > .2) planifier(); // laisse la grille se redresser en douceur
  }
  (racine() || window).addEventListener("scroll", planifier, { passive: true });
  addEventListener("resize", planifier);
  addEventListener("hashchange", () => setTimeout(marquer, 200));
  addEventListener("bs-vue", () => setTimeout(marquer, 250));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", marquer); else marquer();
})();

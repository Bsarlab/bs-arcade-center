/* =========================================================
   Atelier vivant : la couche d'interactions du site
   Survol, clic, défilement, changement de page.
   Se coupe tout seul si « réduire les animations » est activé.
   ========================================================= */
(() => {
  const h = document.documentElement;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const apercu = new URLSearchParams(location.search).has("apercu");
  if (reduit || apercu) return;
  h.classList.add("anim");
  const souris = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const dansFenetre = (el) => !!el.closest?.("dialog");

  /* ---------- 1. Trait de chargement en haut + sens du rideau ---------- */
  const trait = document.createElement("div");
  trait.className = "anim-trait"; trait.setAttribute("aria-hidden", "true");
  const lecture = document.createElement("div");
  lecture.className = "anim-lecture"; lecture.setAttribute("aria-hidden", "true");
  document.body.append(trait, lecture);
  let traitFin = 0;
  addEventListener("hashchange", () => {
    clearTimeout(traitFin);
    trait.classList.remove("fin"); trait.classList.add("en-cours");
    traitFin = setTimeout(() => { trait.classList.add("fin"); setTimeout(() => trait.classList.remove("en-cours", "fin"), 300); }, 420);
  });

  /* ---------- 2. Barre de lecture (défilement) ---------- */
  let attenteDefil = false;
  const majLecture = () => {
    attenteDefil = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    lecture.style.transform = `scaleX(${max > 40 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener("scroll", () => { if (!attenteDefil) { attenteDefil = true; requestAnimationFrame(majLecture); } }, { passive: true });

  /* ---------- 3. Onde au clic + enfoncement ---------- */
  const CLIQUABLES = ".btn, .bouton-rond, .burger, .puce, .carte-jeu, .hero-une, .bande-lien, .nav a, .menu-liens a, .menu-jeu, .jouer-rapide, .carte, .tuile-genre, .palette-liste li, .bouton-compte, .lien-haut";
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const el = e.target.closest?.(CLIQUABLES);
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    let calque = el.querySelector(":scope > .anim-ondes");
    if (!calque) { calque = document.createElement("span"); calque.className = "anim-ondes"; calque.setAttribute("aria-hidden", "true"); el.append(calque); }
    const onde = document.createElement("span");
    const d = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
    onde.className = "anim-onde";
    onde.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    calque.append(onde);
    onde.addEventListener("animationend", () => onde.remove(), { once: true });
    if (!el.matches(".carte-jeu, .hero-une, .carte")) {
      el.classList.remove("anim-rebond"); el.classList.add("anim-presse");
      const lacher = () => { el.classList.remove("anim-presse"); void el.offsetWidth; el.classList.add("anim-rebond"); };
      addEventListener("pointerup", lacher, { once: true }); addEventListener("pointercancel", lacher, { once: true });
    }
    if (e.pointerType === "touch" && el.matches(".btn.plein, .jouer-rapide, .hero-une-jouer")) navigator.vibrate?.(8);
  }, { passive: true });
  document.addEventListener("animationend", (e) => { if (e.animationName === "animRebond") e.target.classList.remove("anim-rebond"); });

  /* ---------- 4. Étoile qui pétille sur les favoris ---------- */
  document.addEventListener("click", (e) => {
    const fav = e.target.closest?.(".bouton-fav");
    if (!fav) return;
    fav.classList.remove("anim-petille"); void fav.offsetWidth; fav.classList.add("anim-petille");
  });

  /* ---------- 5. Titres : les mots montent un par un ---------- */
  const decouper = (titre) => {
    if (titre.dataset.mots) return;
    titre.dataset.mots = "1";
    let n = 0;
    const parcourir = (noeud) => {
      [...noeud.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const morceaux = c.textContent.split(/(\s+)/);
          if (!c.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          morceaux.forEach((m) => {
            if (!m) return;
            if (/^\s+$/.test(m)) { frag.append(m); return; }
            const masque = document.createElement("span"); masque.className = "anim-mot";
            const mot = document.createElement("span"); mot.className = "anim-mot-in"; mot.style.setProperty("--m", n++); mot.textContent = m;
            masque.append(mot); frag.append(masque);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && !c.matches("svg, img, .anim-mot")) parcourir(c);
      });
    };
    parcourir(titre);
  };
  const ioTitres = new IntersectionObserver((l) => l.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("anim-mots-vus"); ioTitres.unobserve(en.target);
  }), { rootMargin: "0px 0px -6% 0px" });

  /* ---------- 6. Images qui sortent du flou ---------- */
  const ioImages = new IntersectionObserver((l) => l.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("anim-net"); ioImages.unobserve(en.target);
  }), { rootMargin: "0px 0px -4% 0px" });

  const brancherVue = () => {
    document.querySelectorAll("#vue h1, #vue .section-tete h2, #vue .defi-jour h2, #vue .bande-contact h2").forEach((t) => {
      if (t.dataset.mots) return;
      decouper(t); ioTitres.observe(t);
    });
    document.querySelectorAll("#vue .carte-jeu-media, #vue .hero-une-image, #vue .carte-image").forEach((m) => {
      if (m.dataset.flou) return;
      m.dataset.flou = "1"; m.classList.add("anim-flou"); ioImages.observe(m);
    });
  };
  let attenteVue = false;
  const vue = $("#vue");
  if (vue) new MutationObserver(() => { if (!attenteVue) { attenteVue = true; requestAnimationFrame(() => { attenteVue = false; brancherVue(); }); } }).observe(vue, { childList: true, subtree: true });
  brancherVue();

  if (!souris) return; // tout ce qui suit dépend d'une souris

  /* ---------- 7. Pastille qui suit le lien survolé dans le menu ---------- */
  const nav = $(".nav");
  if (nav) {
    const ombre = document.createElement("span");
    ombre.className = "anim-nav-survol"; ombre.setAttribute("aria-hidden", "true");
    nav.prepend(ombre);
    nav.addEventListener("pointerover", (e) => {
      const a = e.target.closest("a"); if (!a) return;
      ombre.style.width = a.offsetWidth + "px"; ombre.style.height = a.offsetHeight + "px";
      ombre.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
      nav.classList.add("anim-survole");
    });
    nav.addEventListener("pointerleave", () => nav.classList.remove("anim-survole"));
  }

  /* ---------- 8. Curseur : point + anneau amorti ---------- */
  const point = document.createElement("div"), anneau = document.createElement("div");
  point.className = "anim-point"; anneau.className = "anim-anneau";
  anneau.innerHTML = '<span class="anim-anneau-texte"></span>';
  [point, anneau].forEach((x) => { x.setAttribute("aria-hidden", "true"); document.body.append(x); });
  const texteAnneau = anneau.firstChild;
  let mx = -100, my = -100, ax = -100, ay = -100, actif = false;
  const boucle = () => {
    ax += (mx - ax) * 0.18; ay += (my - ay) * 0.18;
    point.style.transform = `translate(${mx}px, ${my}px)`;
    anneau.style.transform = `translate(${ax}px, ${ay}px)`;
    if (Math.abs(mx - ax) + Math.abs(my - ay) > 0.1) requestAnimationFrame(boucle); else actif = false;
  };
  const relancer = () => { if (!actif) { actif = true; requestAnimationFrame(boucle); } };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    h.classList.add("anim-curseur");
    relancer();
  }, { passive: true });
  document.addEventListener("pointerleave", () => h.classList.remove("anim-curseur"));
  addEventListener("blur", () => h.classList.remove("anim-curseur"));
  document.addEventListener("pointerdown", () => h.classList.add("anim-appui"), { passive: true });
  addEventListener("pointerup", () => h.classList.remove("anim-appui"), { passive: true });
  document.addEventListener("pointerover", (e) => {
    const t = e.target;
    const carte = t.closest?.(".carte-jeu, .hero-une");
    const lien = t.closest?.("a, button, [role='button'], label, select, summary, .puce");
    const texte = t.closest?.("input, textarea, [contenteditable]");
    h.classList.toggle("anim-sur-lien", !!lien && !carte);
    h.classList.toggle("anim-sur-texte", !!texte);
    h.classList.toggle("anim-sur-carte", !!carte);
    texteAnneau.textContent = carte ? (t.closest(".jouer-rapide, [data-jouer]") ? "Jouer" : "Voir") : "";
  }, { passive: true });

  /* ---------- 9. Boutons aimantés ---------- */
  const AIMANTS = ".btn, .bouton-rond, .burger, .jouer-rapide, .hero-une-jouer, .marque, .lien-haut";
  let aimant = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest?.(AIMANTS);
    if (aimant && aimant !== el) { aimant.style.translate = ""; aimant.classList.remove("anim-aimante"); }
    aimant = el && !dansFenetre(el) ? el : null;
    if (!aimant) return;
    const r = aimant.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const f = Math.min(6, r.width * 0.08);
    aimant.classList.add("anim-aimante");
    aimant.style.translate = `${(dx * f).toFixed(1)}px ${(dy * f * 0.8).toFixed(1)}px`;
  }, { passive: true });

  /* ---------- 10. Cartes : inclinaison 3D + reflet + parallaxe interne ---------- */
  let carte = null, rafCarte = 0, ex = 0, ey = 0;
  const lacherCarte = (c) => {
    c.classList.remove("anim-incline");
    ["--ax", "--ay", "--gx", "--gy", "--px", "--py"].forEach((v) => c.style.removeProperty(v));
  };
  const dessinerCarte = () => {
    rafCarte = 0;
    if (!carte) return;
    const r = carte.getBoundingClientRect();
    const x = (ex - r.left) / r.width, y = (ey - r.top) / r.height;
    carte.style.setProperty("--ax", ((0.5 - y) * 7).toFixed(2) + "deg");
    carte.style.setProperty("--ay", ((x - 0.5) * 9).toFixed(2) + "deg");
    carte.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
    carte.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    carte.style.setProperty("--px", ((0.5 - x) * 10).toFixed(1) + "px");
    carte.style.setProperty("--py", ((0.5 - y) * 8).toFixed(1) + "px");
  };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest?.(".carte-jeu, .hero-une, .carte");
    if (carte && carte !== c) lacherCarte(carte);
    carte = c && !dansFenetre(c) ? c : null;
    if (!carte) return;
    carte.classList.add("anim-incline");
    ex = e.clientX; ey = e.clientY;
    if (!rafCarte) rafCarte = requestAnimationFrame(dessinerCarte);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (carte) { lacherCarte(carte); carte = null; } });

  /* ---------- 11. Grand titre de l'accueil qui suit la souris ---------- */
  let rafHero = 0, hx = 0, hy = 0;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || rafHero || scrollY > innerHeight) return;
    hx = e.clientX / innerWidth - 0.5; hy = e.clientY / innerHeight - 0.5;
    rafHero = requestAnimationFrame(() => {
      rafHero = 0;
      const t = $("#vue .hero h1"); if (t) t.style.translate = `${(hx * -8).toFixed(1)}px ${(hy * -6).toFixed(1)}px`;
    });
  }, { passive: true });
})();

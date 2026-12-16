// =========================================================
// BS arcade center : comptes joueurs (Supabase)
// Connexion par e-mail + mot de passe, profil (pseudo + avatar).
// Le profil est transmis aux jeux de trois façons :
//   1. localStorage « bs-profil »  -> { id, pseudo, avatar }
//   2. window.parent.BS_PROFIL      (depuis un jeu ouvert sur le site)
//   3. message { type: "bs-profil", profil } envoyé au jeu quand il s'ouvre
// Réglages dans l'admin, onglet « Comptes ».
// =========================================================
(() => {
  const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  let sb = null, session = null, profil = null, chargement = null, etat = { mode: "connexion", message: "", erreur: "", envoi: false };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reglages = () => (typeof donnees !== "undefined" && donnees?.comptes) || {};
  const actifs = () => { const c = reglages(); return !!(c.actif && /^https:\/\/.+/.test(c.url || "") && (c.cle || "").length > 20); };

  // ---------- Avatars dessinés (images autonomes, utilisables dans les jeux) ----------
  const FONDS = ["#E9DFD3", "#D6E4D2", "#D3DDEA", "#EBD3CC", "#E3D6E6", "#D2E3E3", "#EDE2C4", "#DADADF", "#CFE0D8", "#E8D8C8", "#D9D2EA", "#E6D0D6"];
  const PEAUX = ["#F1D3B3", "#E2B48F", "#C68E63", "#8D5A3B", "#F3DCC4", "#B97C55"];
  const CHEVEUX = ["#2E241C", "#5A4836", "#8C5A2B", "#C9A26B", "#3B3B45", "#A0522D"];
  function avatarDessine(n) {
    const fond = FONDS[n % 12], peau = PEAUX[n % 6], ch = CHEVEUX[(n * 5) % 6], style = n % 4;
    const coiffure = [
      `<path d="M28 44c0-18 10-28 22-28s22 10 22 28c-6-8-14-12-22-12s-16 4-22 12z" fill="${ch}"/>`,
      `<path d="M26 50c-2-22 10-34 24-34s26 12 24 34c-2-10-8-14-10-14-6 4-22 4-28 0-2 0-8 4-10 14z" fill="${ch}"/><circle cx="50" cy="14" r="9" fill="${ch}"/>`,
      `<path d="M26 40c4-16 14-22 24-22s20 6 24 22H26z" fill="${ch}"/><rect x="22" y="38" width="56" height="6" rx="3" fill="${ch}"/>`,
      `<path d="M24 58c-4-26 8-42 26-42s30 16 26 42c-2-14-6-22-10-24-10 6-22 6-32 0-4 2-8 10-10 24z" fill="${ch}"/>`,
    ][style];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${fond}"/><path d="M18 100c2-20 16-30 32-30s30 10 32 30z" fill="${ch}" opacity=".85"/><rect x="42" y="60" width="16" height="14" rx="6" fill="${peau}"/><circle cx="50" cy="46" r="22" fill="${peau}"/>${coiffure}<circle cx="42" cy="48" r="2.6" fill="#2A211A"/><circle cx="58" cy="48" r="2.6" fill="#2A211A"/><path d="M43 56c4 4 10 4 14 0" stroke="#2A211A" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="37" cy="54" r="3" fill="#E89A8A" opacity=".45"/><circle cx="63" cy="54" r="3" fill="#E89A8A" opacity=".45"/></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  const AVATARS = Array.from({ length: 12 }, (_, i) => avatarDessine(i));
  const avatarDe = (p) => p?.avatar || AVATARS[0];

  // ---------- Transmission du profil aux jeux ----------
  function partagerProfil() {
    const p = session && profil ? { id: session.user.id, pseudo: profil.pseudo, avatar: avatarDe(profil) } : null;
    window.BS_PROFIL = p;
    try { p ? localStorage.setItem("bs-profil", JSON.stringify(p)) : localStorage.removeItem("bs-profil"); } catch {}
    const f = document.querySelector("#scene iframe");
    try { f?.contentWindow?.postMessage({ type: "bs-profil", profil: p }, "*"); } catch {}
    majBouton();
  }
  // Un jeu peut aussi demander le profil : postMessage({ type: "bs-profil?" })
  addEventListener("message", (e) => {
    if (e.data?.type === "bs-profil?" && e.source) e.source.postMessage({ type: "bs-profil", profil: window.BS_PROFIL || null }, "*");
  });

  // ---------- Supabase ----------
  function chargerLib() {
    if (window.supabase?.createClient) return Promise.resolve();
    chargement ??= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = LIB; s.onload = ok; s.onerror = () => ko(new Error("lib")); document.head.appendChild(s); });
    return chargement;
  }
  async function lireProfil() {
    if (!session) { profil = null; return; }
    let { data, error } = await sb.from("profils").select("pseudo, avatar, tag").eq("id", session.user.id).maybeSingle();
    if (error) ({ data } = await sb.from("profils").select("pseudo, avatar").eq("id", session.user.id).maybeSingle());
    profil = data || { pseudo: session.user.user_metadata?.pseudo || session.user.email.split("@")[0], avatar: "" };
  }
  window.demarrerComptes = async () => {
    majBouton();
    if (!actifs() || sb || (typeof apercu !== "undefined" && apercu)) return;
    try {
      await chargerLib();
      const c = reglages();
      // Retour d'un mail (mot de passe oublié, confirmation d'inscription) : Supabase ajoute ses jetons
      // à la fin de l'adresse, parfois après « #/compte ». On les remet seuls pour que Supabase les lise.
      const retourMail = location.hash.match(/[#&?\/]((?:access_token|error)=.*)$/);
      let retour = null;
      if (retourMail) {
        const p = new URLSearchParams(retourMail[1]);
        retour = { recuperation: p.get("type") === "recovery", erreur: p.get("error_description") || p.get("error") };
        history.replaceState(null, "", location.pathname + location.search + "#" + retourMail[1]);
      }
      sb = window.supabase.createClient(c.url.trim(), c.cle.trim(), { auth: { persistSession: true, storageKey: "bs-session" } });
      ({ data: { session } } = await sb.auth.getSession());
      if (retour) {
        if (retour.erreur) etat = { ...etat, mode: "oubli", message: "", erreur: "Ce lien a expiré ou a déjà servi. Redemande un mail ci-dessous." };
        else if (retour.recuperation && session) etat = { ...etat, mode: "nouveau-mdp", message: "", erreur: "" };
        history.replaceState(null, "", location.pathname + location.search);
        location.hash = "#/compte";
      }
      await lireProfil();
      partagerProfil();
      setTimeout(() => window.BS_PLATEFORME.verifierNouveautes?.(), 1200);
      window.dispatchEvent(new CustomEvent("bs-session"));
      setTimeout(rafraichirPastilleObjectifs, 2500);
      setTimeout(() => window.BS_PLATEFORME.demarrerFil?.(), 3000);
      setTimeout(() => { if (new Date().getDay() === 1) window.BS_PLATEFORME.recapSemaine?.(false); }, 6000);
      // Ne jamais attendre un appel Supabase directement dans ce rappel : la bibliothèque reste
      // bloquée (ex. « Enregistrer » le nouveau mot de passe ne répondait plus). On décale avec setTimeout.
      sb.auth.onAuthStateChange((evt, s) => setTimeout(async () => {
        session = s;
        if (evt === "PASSWORD_RECOVERY") { etat.mode = "nouveau-mdp"; }
        await lireProfil(); partagerProfil();
        if (evt === "SIGNED_IN") setTimeout(() => window.BS_PLATEFORME.verifierNouveautes?.(), 1200);
        if (evt === "SIGNED_IN" || evt === "SIGNED_OUT") { window.dispatchEvent(new CustomEvent("bs-session")); rafraichirPastilleObjectifs(); }
        if (typeof pageActuelle !== "undefined" && pageActuelle === "compte") rafraichir();
      }, 0));
      if (typeof pageActuelle !== "undefined" && pageActuelle === "compte") rafraichir();
    } catch (e) {
      console.error(e);
      etat.erreur = "Les comptes sont momentanément indisponibles.";
    }
  };

  // ---------- Bouton en haut à droite ----------
  function majBouton() {
    const b = $("btnCompte"); if (!b) return;
    b.hidden = !actifs();
    boutonObjectifs(); if ($("btnObjectifs")) $("btnObjectifs").hidden = !actifs();
    if (session && profil) {
      b.innerHTML = `<img src="${esc(avatarDe(profil))}" alt=""><span>${esc(profil.pseudo)}</span>`;
      b.classList.add("connecte"); b.setAttribute("aria-label", "Mon compte : " + profil.pseudo);
    } else {
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg><span>${esc(T("compte_connexion"))}</span>`;
      b.classList.remove("connecte"); b.setAttribute("aria-label", T("compte_connexion"));
    }
    window.BS_PLATEFORME?.majCloche?.();
    const co = !!(session && profil && actifs());
    document.querySelectorAll('.nav a[data-page="amis"]').forEach((a) => { a.hidden = !co; });
    const ml = $("menuLiens");
    if (ml) { ml.querySelector("[data-menu-amis]")?.remove(); if (co) ml.insertAdjacentHTML("beforeend", `<li data-menu-amis><a href="#/amis" data-page="amis"><span class="menu-num">${I.amis}</span>${esc(T("nav_amis"))}</a></li>`); }
    if (typeof majNav === "function") requestAnimationFrame(majNav);
    const lp = $("lecteurProfil");
    if (lp) { lp.hidden = true; if (profil) lp.innerHTML = `<img src="${esc(avatarDe(profil))}" alt=""><span>${esc(profil.pseudo)}</span>`; }
  }
  window.majCompte = majBouton;

  // ---------- Page « Mon compte » ----------
  const rafraichir = () => { const v = $("vue"); if (v && pageActuelle === "compte") { v.innerHTML = PAGES.compte(); } };
  const champ = (id, label, type, extra = "") => `<label class="champ-compte"><span>${label}</span><input id="${id}" name="${id}" type="${type}" ${extra}></label>`;
  const alerte = () => (etat.erreur ? `<p class="alerte erreur" role="alert">${esc(etat.erreur)}</p>` : etat.message ? `<p class="alerte" role="status">${esc(etat.message)}</p>` : "");

  PAGES.compte = () => {
    const entete = (titre, texte) => `<section class="entete-page"><div class="conteneur entete-illu"><div><p class="etiquette">${t("compte_etiquette")}</p><h1>${titre}</h1><p class="accroche">${texte}</p></div>${dessin("choisir", "entete-dessin")}</div></section>`;
    if (!actifs()) return entete(t("compte_titre_off"), t("compte_texte_off"));
    if (!sb && !(typeof apercu !== "undefined" && apercu)) return entete(t("compte_titre"), t("compte_chargement")) + `<section class="section serree"><div class="conteneur">${alerte()}</div></section>`;
    if (etat.mode === "nouveau-mdp") return entete(t("compte_mdp_titre"), "") + `<section class="section serree"><div class="conteneur"><form class="carte-compte" data-compte="nouveau-mdp">${alerte()}
      ${champ("cMdp", t("compte_nouveau_mdp"), "password", 'required minlength="6" autocomplete="new-password"')}
      <button class="btn plein grand" type="submit" ${etat.envoi ? "disabled" : ""}>${t("compte_enregistrer")}</button></form></div></section>`;

    if (!session) {
      const inscription = etat.mode === "inscription", oubli = etat.mode === "oubli";
      return entete(t("compte_titre"), t("compte_texte")) + `
  <section class="section serree"><div class="conteneur">
    <div class="compte-grille">
      <form class="carte-compte" data-compte="${etat.mode}" novalidate>
        <div class="onglets-compte" role="tablist">
          <button type="button" role="tab" data-mode-compte="connexion" aria-selected="${etat.mode === "connexion"}">${t("compte_onglet_connexion")}</button>
          <button type="button" role="tab" data-mode-compte="inscription" aria-selected="${inscription}">${t("compte_onglet_inscription")}</button>
        </div>
        ${alerte()}
        ${inscription ? champ("cPseudo", t("compte_pseudo"), "text", 'required maxlength="30" autocomplete="nickname"') : ""}
        ${champ("cEmail", t("compte_email"), "email", 'required autocomplete="email"')}
        ${oubli ? "" : champ("cMdp", t("compte_mdp"), "password", `required minlength="6" autocomplete="${inscription ? "new-password" : "current-password"}"`)}
        <button class="btn plein grand" type="submit" ${etat.envoi ? "disabled" : ""}>${oubli ? t("compte_envoyer_lien") : inscription ? t("compte_creer") : t("compte_se_connecter")}</button>
        ${etat.mode === "connexion" ? `<button class="lien-discret" type="button" data-mode-compte="oubli">${t("compte_oubli")}</button>` : oubli ? `<button class="lien-discret" type="button" data-mode-compte="connexion">${t("compte_retour")}</button>` : ""}
        <p class="compte-note">${t("compte_note")}</p>
      </form>
      <div class="compte-atouts">
        <div class="compte-avatars-demo" aria-hidden="true">${AVATARS.slice(0, 6).map((a) => `<img src="${a}" alt="">`).join("")}</div>
        <ul>${["compte_atout1", "compte_atout2", "compte_atout3"].map((k) => `<li>${I.coche}${t(k)}</li>`).join("")}</ul>
      </div>
    </div>
  </div></section>`;
    }

    const p = profil || { pseudo: "", avatar: "" }, choisi = avatarDe(p).replace(/#c=[a-z0-9]+$/, "");
    setTimeout(remplirCadres, 0);
    return entete(`${t("compte_bonjour")} ${esc(p.pseudo)}`, t("compte_texte_connecte")) + `
  <section class="section serree"><div class="conteneur">
    <form class="carte-compte large" data-compte="profil">
      ${alerte()}
      <div class="profil-tete">
        <span class="profil-avatar"><img id="apercuAvatar" src="${esc(avatarDe(p))}" alt=""></span>
        <div class="profil-champs">
          ${champ("cPseudo", t("compte_pseudo"), "text", `required maxlength="30" value="${esc(p.pseudo)}" autocomplete="nickname"`)}
          <p class="meta">${esc(session.user.email)}${p.tag ? ` · ${t("amis_mon_code")} : <b>${esc(p.pseudo)}#${esc(p.tag)}</b>` : ""}</p>
        </div>
      </div>
      <p class="sous-titre">${t("compte_choisir_avatar")}</p>
      <div class="grille-avatars" role="radiogroup" aria-label="${t("compte_choisir_avatar")}">
        ${AVATARS.map((a, i) => `<button type="button" class="choix-avatar" role="radio" aria-checked="${a === choisi}" data-avatar="${i}"><img src="${a}" alt="Avatar ${i + 1}"></button>`).join("")}
        <label class="choix-avatar photo" title="${t("compte_ma_photo")}">${I.photo}<span>${t("compte_ma_photo")}</span><input type="file" id="cPhoto" accept="image/png,image/jpeg,image/webp" hidden></label>
      </div>
      <div id="cadresProfil" class="cadres-profil"></div>
      <div class="boutons">
        <button class="btn plein grand" type="submit" ${etat.envoi ? "disabled" : ""}>${t("compte_enregistrer")}</button>
        <a class="btn grand" href="#/jeux">${t("compte_aller_jouer")}</a>
        <a class="btn grand" href="#/joueur/${esc(session.user.id)}">${t("joueur_mon_profil")}</a>
        <a class="btn grand" href="#/amis">${I.amis}${t("nav_amis")}</a>
        <button class="btn grand" type="button" data-deconnexion>${t("compte_deconnexion")}</button>
      </div>
    </form>
  </div></section>`;
  };

  // ---------- Cadres gagnés dans CARDS CENTER : on choisit celui qui s'affiche autour de sa photo, partout sur le site ----------
  const NOMS_CADRES = { or: "Dragon rouge", argent: "Couronne d'argent", bronze: "Couronne de bronze", top10: "Top 10 de la ligue", assidu: "Assidu", supreme: "Suprême", god: "Béni des dieux" };
  async function remplirCadres() {
    const z = $("cadresProfil"); if (!z || !sb || !session) return;
    const { data, error } = await sb.rpc("tcg_cadres_lire");
    if (error || !data || !$("cadresProfil")) return;
    const base = (imageSure(data.avatar) || "").replace(/#c=[a-z0-9]+$/, ""), actuel = ((data.avatar || "").match(/#c=([a-z0-9]+)$/) || [])[1] || "";
    const liste = data.cadres || [], apercu = base || AVATARS[0];
    // Progression vers les cadres des autres jeux (objectifs du jour)
    let prog = {};
    try { const r = await sb.rpc("jeu_objectifs_resume"); Object.values(r.data || {}).forEach((v) => (prog[v.cadre] = v.jours)); } catch {}
    const catalogue = (window.BS_CADRES && (BS_CADRES.catalogue ? BS_CADRES.catalogue(liste) : BS_CADRES.jeux)) || [];
    z.innerHTML = `<p class="sous-titre">Mes cadres de profil</p>
      <p class="meta">Ton cadre s'affiche autour de ta photo partout sur le site. Les cadres verrouillés montrent ce que tu peux gagner.</p>
      ${!base && liste.length ? `<p class="meta">Enregistre d'abord un avatar pour pouvoir y mettre un cadre.</p>` : ""}
      ${catalogue.map((g) => `<div class="cadres-jeu"><p class="cadres-jeu-titre">${esc(g.jeu)} <span>${g.cadres.filter((c) => liste.includes(c.id)).length} / ${g.cadres.length}</span></p>
      <div class="grille-cadres">
        ${g === catalogue[0] ? `<button type="button" class="choix-cadre" data-cadre-profil="" aria-pressed="${!actuel}" ${base ? "" : "disabled"}><span class="choix-cadre-img"><img src="${esc(apercu)}" alt=""></span><b>Sans cadre</b></button>` : ""}
        ${g.cadres.map((c) => { const a = liste.includes(c.id);
          return `<button type="button" class="choix-cadre${a ? "" : " verrou"}" ${a && base ? `data-cadre-profil="${esc(c.id)}"` : "disabled"} aria-pressed="${actuel === c.id}" title="${esc(c.comment)}">
            <span class="choix-cadre-img"><img src="${esc(apercu + "#c=" + c.id)}" alt=""></span><b>${esc(c.nom)}</b>
            <small>${a ? (actuel === c.id ? "Affiché" : "Débloqué · clique pour l'afficher") : "🔒 " + esc(c.comment) + (c.id in prog ? ` <em>${prog[c.id]} / 3 jours</em>` : "")}</small></button>`; }).join("")}
      </div></div>`).join("")}`;
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-cadre-profil]"); if (!b || !sb) return;
    const { error } = await sb.rpc("tcg_equiper", { p_cadre: b.dataset.cadreProfil || null });
    if (error) { notifier("Impossible de changer de cadre"); return; }
    await lireProfil(); partagerProfil();
    const ap = $("apercuAvatar"); if (ap) ap.src = avatarDe(profil);
    notifier(b.dataset.cadreProfil ? "Cadre affiché sur ton profil !" : "Cadre retiré"); remplirCadres();
  });

  // ---------- Actions ----------
  let avatarChoisi = null, photoEnAttente = null;
  const trad = (m) => {
    const s = String(m || "");
    if (/Invalid login/i.test(s)) return "E-mail ou mot de passe incorrect.";
    if (/already registered|already been registered/i.test(s)) return "Un compte existe déjà avec cet e-mail. Connecte-toi.";
    if (/Password should be/i.test(s)) return "Le mot de passe doit faire au moins 6 caractères.";
    if (/Email not confirmed/i.test(s)) return "Confirme d'abord ton e-mail grâce au lien reçu.";
    if (/rate limit|too many/i.test(s)) return "Trop d'essais, réessaie dans quelques minutes.";
    if (/valid email|invalid email/i.test(s)) return "Cette adresse e-mail n'est pas valide.";
    if (/different from the old/i.test(s)) return "Choisis un mot de passe différent de l'ancien.";
    if (/session missing|session_not_found/i.test(s)) return "Ce lien n'est plus valable. Redemande un mail « mot de passe oublié ».";
    if (/^Le serveur/.test(s)) return s;
    const attente = s.match(/after (\d+) seconds?/i);
    if (attente) return `Un e-mail vient déjà d'être demandé. Réessaie dans ${attente[1]} secondes.`;
    if (/sending (recovery|confirmation|magic link)? ?e-?mail/i.test(s)) return "L'e-mail n'a pas pu partir. Réessaie dans quelques minutes.";
    return "Une erreur est survenue. Réessaie dans un instant." + (s ? ` (${s.slice(0, 120)})` : "");
  };
  async function redimensionner(fichier) {
    const img = await createImageBitmap(fichier);
    const c = document.createElement("canvas"), t = 256; c.width = c.height = t;
    const s = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, t, t);
    return new Promise((ok) => c.toBlob(ok, "image/jpeg", .86));
  }
  const adresseSite = () => location.origin + location.pathname;

  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-mode-compte]");
    if (m) { etat = { ...etat, mode: m.dataset.modeCompte, message: "", erreur: "" }; rafraichir(); return; }
    const a = e.target.closest("[data-avatar]");
    if (a) {
      avatarChoisi = AVATARS[Number(a.dataset.avatar)]; photoEnAttente = null;
      document.querySelectorAll(".choix-avatar").forEach((b) => b.setAttribute("aria-checked", String(b === a)));
      $("apercuAvatar").src = avatarChoisi; return;
    }
    if (e.target.closest("[data-deconnexion]")) { sb?.auth.signOut(); etat = { mode: "connexion", message: "À bientôt !", erreur: "" }; }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "cPhoto" || !e.target.files[0]) return;
    try {
      photoEnAttente = await redimensionner(e.target.files[0]); avatarChoisi = null;
      $("apercuAvatar").src = URL.createObjectURL(photoEnAttente);
      document.querySelectorAll(".choix-avatar").forEach((b) => b.setAttribute("aria-checked", String(b.classList.contains("photo"))));
    } catch { notifier("Cette image n'a pas pu être lue"); }
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-compte]"); if (!f || !sb) return;
    e.preventDefault();
    const v = (id) => (f.querySelector("#" + id)?.value || "").trim();
    etat = { ...etat, envoi: true, erreur: "", message: "" };
    const garder = { email: v("cEmail"), pseudo: v("cPseudo") };
    try {
      const mode = f.dataset.compte;
      if (mode === "connexion") {
        const { error } = await sb.auth.signInWithPassword({ email: v("cEmail"), password: v("cMdp") });
        if (error) throw error;
        etat.message = "";
      } else if (mode === "inscription") {
        if (!v("cPseudo")) throw new Error("pseudo");
        const { data, error } = await sb.auth.signUp({ email: v("cEmail"), password: v("cMdp"), options: { data: { pseudo: v("cPseudo") }, emailRedirectTo: adresseSite() + "#/compte" } });
        if (error) throw error;
        if (data.session) {
          session = data.session;
          await sb.from("profils").upsert({ id: data.user.id, pseudo: v("cPseudo"), avatar: AVATARS[Math.floor(Math.random() * 12)] });
          await lireProfil(); partagerProfil();
          etat.message = "Bienvenue ! Choisis ton avatar.";
        } else {
          etat.mode = "connexion"; etat.message = "Compte créé ! Clique sur le lien reçu par e-mail pour l'activer, puis connecte-toi.";
        }
      } else if (mode === "oubli") {
        const { error } = await sb.auth.resetPasswordForEmail(v("cEmail"), { redirectTo: adresseSite() + "#/compte" });
        if (error) throw error;
        etat.message = "Si un compte existe, un e-mail pour changer de mot de passe vient d'être envoyé.";
      } else if (mode === "nouveau-mdp") {
        const delai = new Promise((_, non) => setTimeout(() => non(new Error("Le serveur ne répond pas. Recharge la page puis réessaie.")), 20000));
        const { error } = await Promise.race([sb.auth.updateUser({ password: v("cMdp") }), delai]);
        if (error) throw error;
        etat.mode = "connexion"; etat.message = "Mot de passe changé ! Tu es connecté.";
      } else if (mode === "profil") {
        if (!v("cPseudo")) throw new Error("pseudo");
        let avatar = avatarChoisi || profil?.avatar || AVATARS[0];
        if (photoEnAttente) {
          const chemin = `${session.user.id}/avatar.jpg`;
          const { error } = await sb.storage.from("avatars").upload(chemin, photoEnAttente, { upsert: true, contentType: "image/jpeg", cacheControl: "60" });
          if (error) throw error;
          avatar = sb.storage.from("avatars").getPublicUrl(chemin).data.publicUrl + "?v=" + Date.now();
        }
        // On garde le cadre gagné quand on change d'avatar
        const cadre = (profil?.avatar || "").match(/#c=[a-z0-9]+$/)?.[0] || "";
        avatar = avatar.replace(/#c=[a-z0-9]+$/, "") + cadre;
        const { error } = await sb.from("profils").upsert({ id: session.user.id, pseudo: v("cPseudo").slice(0, 30), avatar, maj: new Date().toISOString() });
        if (error) throw error;
        photoEnAttente = null; avatarChoisi = null;
        await lireProfil(); partagerProfil();
        notifier("Profil enregistré !");
      }
    } catch (err) {
      console.error(err);
      etat.erreur = err?.message === "pseudo" ? "Choisis un pseudo." : trad(err?.message);
    }
    etat.envoi = false;
    rafraichir();
    // On garde ce qui a été tapé après un message d'erreur
    if (etat.erreur) { if ($("cEmail") && garder.email) $("cEmail").value = garder.email; if ($("cPseudo") && garder.pseudo && !session) $("cPseudo").value = garder.pseudo; }
  });

  // =========================================================
  // Sauvegardes liées au compte + classements (utilisés par les jeux)
  // =========================================================
  const EXCLUES = /^(bs-|sb-)/;
  const REGISTRE = "bs-cles-jeux"; // { idDuJeu: [clés localStorage écrites par ce jeu] }
  const lireLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const clesDuJeu = (id) => new Set(lireLS(REGISTRE, {})[id] || []);
  function noterCles(id, cles) {
    const r = lireLS(REGISTRE, {}); r[id] = [...new Set([...(r[id] || []), ...cles])];
    try { localStorage.setItem(REGISTRE, JSON.stringify(r)); } catch {}
  }
  const instantane = () => { const m = new Map(); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!EXCLUES.test(k)) m.set(k, localStorage.getItem(k)); } return m; };
  let partie = null; // { id, avant: Map, cles: Set, envoye: string, minuterie }
  const connecte = () => !!(sb && session);

  async function envoyerSauvegarde(final) {
    const p = partie; if (!p || !connecte()) return;
    const maintenant = instantane();
    maintenant.forEach((v, k) => { if (p.avant.get(k) !== v) p.cles.add(k); });
    noterCles(p.id, p.cles);
    const donneesJeu = {}; p.cles.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) donneesJeu[k] = v; });
    const texte = JSON.stringify(donneesJeu);
    if (texte === p.envoye || texte === "{}") return;
    p.envoye = texte;
    try {
      const { error } = await sb.from("sauvegardes").upsert({ joueur: session.user.id, jeu: p.id, donnees: { cles: donneesJeu }, maj: new Date().toISOString() });
      if (error) throw error;
      if (final) notifier(T("sauvegarde_ok"));
    } catch (e) { console.warn("Sauvegarde non envoyée", e); p.envoye = ""; }
  }

  // ---------- Joueurs présents dans un jeu (temps réel Supabase) ----------
  let salle = null;
  // « #c=xxx » à la fin = cadre de profil gagné dans CARDS CENTER (affiché par style.css)
  const imageSure = (u) => { u = String(u || ""); return /^data:image\/svg\+xml,[A-Za-z0-9%._~!*()-]+(#c=[a-z0-9]+)?$/.test(u) || /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/avatars\/[A-Za-z0-9\/_.-]+(\?v=\d+)?(#c=[a-z0-9]+)?$/.test(u) ? u : ""; };
  function afficherPresents(liste) {
    const z = $("lecteurJoueurs"); if (!z) return;
    z.hidden = !liste.length;
    $("lecteurProfil") && ($("lecteurProfil").hidden = true);
    const moi = session?.user?.id, max = 6;
    z.innerHTML = `<span class="presents-titre">${liste.length > 1 ? liste.length + " " + esc(T("presents_titre_n")) : esc(T("presents_titre_1"))}</span>`
      + liste.slice(0, max).map((p) => `<span class="present ${p.id === moi ? "moi" : ""}" title="${esc(p.pseudo)}"><img src="${esc(imageSure(p.avatar) || AVATARS[0])}" alt=""><b>${esc(p.id === moi ? T("classement_toi") : p.pseudo)}</b></span>`).join("")
      + (liste.length > max ? `<span class="present plus">+${liste.length - max}</span>` : "");
  }
  async function rejoindreSalle(id) {
    quitterSalle();
    if (!sb?.channel) return;
    const moi = session?.user?.id;
    salle = sb.channel("jeu-" + id, { config: { presence: { key: moi || "invite-" + Math.random().toString(36).slice(2) } } });
    salle.on("presence", { event: "sync" }, () => {
      const etat = salle.presenceState(), vus = new Map();
      Object.values(etat).flat().forEach((p) => { if (p.id && p.pseudo && !vus.has(p.id)) vus.set(p.id, { id: p.id, pseudo: String(p.pseudo).slice(0, 30), avatar: p.avatar }); });
      const liste = [...vus.values()].sort((a, b) => (a.id === moi ? -1 : b.id === moi ? 1 : 0));
      afficherPresents(liste);
    });
    salle.subscribe(async (statut) => {
      if (statut === "SUBSCRIBED" && session && profil) await salle.track({ id: session.user.id, pseudo: profil.pseudo, avatar: avatarDe(profil) });
    });
  }
  function quitterSalle() {
    if (salle) { try { sb.removeChannel(salle); } catch {} salle = null; }
    const z = $("lecteurJoueurs"); if (z) { z.hidden = true; z.innerHTML = ""; }
  }

  // Affichage d'un score. Formats spéciaux (choisis par le jeu avec « libelle ») :
  //   "chrono"         -> le score est un temps en secondes
  //   "chrono+argent"  -> temps en secondes, moins l'argent final / 10 000 000 (le plus rapide gagne, puis le plus riche)
  //   "chrono+max"     -> temps en secondes, moins la plus grosse somme atteinte / 10 000 000 (le plus rapide gagne, puis le plus riche)
  const FORMATS = { chrono: "Temps", "chrono+argent": "Temps (argent final)", "chrono+max": "Temps (argent max)" };
  const duree = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min ${String(x).padStart(2, "0")} s`; };
  function texteScore(l) {
    const v = Number(l?.score);
    if (l?.libelle === "chrono") return duree(v);
    if (l?.libelle === "chrono+argent" || l?.libelle === "chrono+max") { const sec = Math.ceil(v - 1e-9), argent = Math.round((sec - v) * 1e7); return duree(sec) + " (" + argent.toLocaleString(window.BS_LOCALE || "fr-FR") + " $)"; }
    return v.toLocaleString(window.BS_LOCALE || "fr-FR");
  }
  const uniteScore = (l) => (l?.ordre === "cumul" ? T("classement_victoires") : FORMATS[l?.libelle] || l?.libelle || T("classement_score"));

  // Si Supabase refuse un score, on le dit au lieu de l'ignorer
  function erreurScore(e) {
    const m = String((e && (e.code + " " + e.message)) || "");
    notifier(/PGRST202|42883|does not exist|Could not find/i.test(m)
      ? "Score non enregistré : la base des classements n'est pas installée (admin → Comptes → code SQL)."
      : /JWT|401|expired/i.test(m) ? "Score non enregistré : reconnecte-toi à ton compte." : "Score non enregistré : " + (e?.message || "erreur inconnue"), 6000);
  }
  // ---------- Objectifs du jour des jeux du site (3 par jour ; 3 jours complets = le cadre du jeu) ----------
  const JEUX_OBJECTIFS = { jmvgdsi5v: "Golf with TEC3H", jmvgplix8: "BRELAN", jmvhuwavm: "Loup-Garou de Brumeval", jmw0lc154: "ZONE 67", jmw0rvbcc: "Cul Sec !" };
  const JEUX_HEBDO = { jmw0lc154: true };
  const etatObjectifs = {};
  // Pendant qu'on joue (onglet visible), le site compte une minute de jeu toutes les minutes
  function demarrerChrono(id) {
    if (!JEUX_OBJECTIFS[id]) return null;
    let premiere = true;
    return setInterval(async () => {
      if (document.visibilityState !== "visible" || !connecte()) return;
      const { data, error } = await sb.rpc("jeu_session", { p_jeu: id, p_secondes: 60, p_nouvelle: premiere });
      if (error) { console.warn(error); return; }
      premiere = false; suivreObjectifs(id, data);
    }, 60000);
  }
  // Prévient le joueur quand il finit ses objectifs du jour ou débloque le cadre du jeu
  function suivreObjectifs(id, d) {
    if (!d) return;
    const avant = etatObjectifs[id]; etatObjectifs[id] = d;
    if (avant) {
      const nom = (window.BS_CADRES?.trouver?.(d.cadre) || {}).nom || "du jeu";
      const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
      if (d.debloque && !avant.debloque) notifier(auHasard([`🎉 Nouveau cadre débloqué : « ${nom} » ! Va dans ton profil pour l'afficher.`, `🖼️ Le cadre « ${nom} » est à toi. Il t'attend dans ton profil.`, `👑 Trois jours parfaits : « ${nom} » rejoint ta collection !`]), 7000);
      else if (d.complet && !avant.complet) notifier(auHasard([`✅ Tous les objectifs du jour sont faits (${d.jours} / ${d.jours_but} jours pour le cadre)`, `🔥 Journée parfaite ! ${d.jours} / ${d.jours_but} jours pour le cadre`, `🏁 Carton plein aujourd'hui : ${d.jours} / ${d.jours_but} vers le cadre`]), 6000);
      else d.objectifs.forEach((o, i) => { if (o.fait && !avant.objectifs?.[i]?.fait) notifier(auHasard([`✅ Objectif réussi : ${o.nom}`, `🎯 Dans le mille : ${o.nom}`, `⭐ Un de moins : ${o.nom}`, `💪 Bien joué, c'est fait : ${o.nom}`, `🕹️ Objectif validé : ${o.nom}`]), 4500); });
    }
    if (document.getElementById("objectifsJeu")?.dataset.jeu === id) dessinerObjectifs(id, d);
  }
  function dessinerObjectifs(id, d) {
    const zone = document.getElementById("objectifsJeu"); if (!zone) return;
    const c = window.BS_CADRES?.trouver?.(d.cadre), av = (imageSure(profil?.avatar) || "").replace(/#c=[a-z0-9]+$/, "") || AVATARS[0];
    const pct = (o) => Math.round((o.val / o.but) * 100);
    const val = (o) => o.type === "secondes" ? `${Math.floor(o.val / 60)} / ${Math.floor(o.but / 60)} min` : `${o.val} / ${o.but}`;
    zone.innerHTML = `<div class="conteneur"><div class="objectifs-jeu">
      <div class="objectifs-liste"><p class="etiquette">Objectifs du jour</p><h2>${d.complet ? "Tout est fait pour aujourd'hui !" : "Joue pour gagner le cadre du jeu"}</h2>
        <ul>${d.objectifs.map((o) => `<li class="${o.fait ? "fait" : ""}"><span class="coche">${o.fait ? "✓" : ""}</span><div><b>${esc(o.nom)}</b><i style="--p:${pct(o)}%"></i></div><small>${val(o)}</small></li>`).join("")}</ul>
        <p class="meta">Les objectifs reviennent chaque jour à minuit. Le temps compte seulement quand le jeu est ouvert à l'écran.</p></div>
      <div class="objectifs-cadre${d.debloque ? "" : " verrou"}"><span class="choix-cadre-img"><img src="${esc(av + "#c=" + d.cadre)}" alt=""></span>
        <b>${esc(c?.nom || "Cadre du jeu")}</b>
        <small>${d.debloque ? "Débloqué ! Affiche-le depuis ton profil." : `🔒 Réussis tous les objectifs du jour ${d.jours_but} jours différents · ${d.jours} / ${d.jours_but}`}</small></div>
    </div></div>`;
  }
  async function afficherObjectifs(id) {
    const classement = document.getElementById("classementJeu");
    if (!JEUX_OBJECTIFS[id] || !classement || !connecte()) { document.getElementById("objectifsJeu")?.remove(); return; }
    let zone = document.getElementById("objectifsJeu");
    if (!zone) { zone = document.createElement("section"); zone.className = "section serree"; zone.id = "objectifsJeu"; classement.before(zone); }
    zone.dataset.jeu = id;
    const { data, error } = await sb.rpc("jeu_objectifs", { p_jeu: id });
    if (error || !data) { zone.remove(); return; }
    etatObjectifs[id] = data; dessinerObjectifs(id, data);
    if (JEUX_HEBDO[id]) {
      const r = await sb.rpc("jeu_hebdo", { p_jeu: id });
      if (r.data && document.getElementById("objectifsJeu")?.dataset.jeu === id) dessinerHebdo(r.data);
    }
  }
  function dessinerHebdo(h) {
    const z = document.querySelector("#objectifsJeu .objectifs-jeu"); if (!z) return;
    z.querySelector(".objectifs-hebdo")?.remove();
    const fin = new Date(h.fin + "T00:00:00"), jours = Math.max(1, Math.ceil((fin - Date.now()) / 864e5));
    const val = (o) => o.type === "secondes" ? `${Math.floor(o.val / 60)} / ${Math.floor(o.but / 60)} min` : `${o.val} / ${o.but}`;
    const eu = h.obtenus.includes(h.skin);
    z.insertAdjacentHTML("beforeend", `<div class="objectifs-hebdo"><div class="objectifs-liste"><p class="etiquette">Missions de la semaine · encore ${jours} jour${jours > 1 ? "s" : ""}</p>
      <h2>${eu ? `Skin « ${esc(h.skin_nom)} » gagné !` : `Gagne le skin « ${esc(h.skin_nom)} »`}</h2>
      <ul>${h.missions.map((o) => `<li class="${o.fait ? "fait" : ""}"><span class="coche">${o.fait ? "✓" : ""}</span><div><b>${esc(o.nom)}</b><i style="--p:${Math.round((o.val / o.but) * 100)}%"></i></div><small>${val(o)}</small></li>`).join("")}</ul>
      <p class="meta">Chaque lundi : 3 nouvelles missions et un nouveau skin. Un skin gagné est à toi pour toujours : choisis-le dans la Garde-robe du jeu.</p></div></div>`);
  }
  // ---------- Tous les objectifs : bouton « cible » de l'en-tête ----------
  const ID_CARTES = "jmwdr0y57";
  async function lireTousObjectifs() {
    const ids = Object.keys(JEUX_OBJECTIFS);
    const sur = (pr) => pr.then((r) => (r.error ? null : r.data)).catch(() => null);
    const [jeux, hebdo, cartes] = await Promise.all([
      Promise.all(ids.map((id) => sur(sb.rpc("jeu_objectifs", { p_jeu: id })).then((d) => ({ id, d })))),
      Promise.all(Object.keys(JEUX_HEBDO).map((id) => sur(sb.rpc("jeu_hebdo", { p_jeu: id })).then((d) => ({ id, d })))),
      sur(sb.rpc("tcg_objectifs")),
    ]);
    return { jeux, hebdo: Object.fromEntries(hebdo.map((h) => [h.id, h.d])), cartes };
  }
  const resteDuJour = (o) => o.jeux.reduce((n, j) => n + (j.d?.objectifs || []).filter((x) => !x.fait).length, 0)
    + (o.cartes?.objectifs || []).filter((x) => x.type === "jour" && !x.gagne && x.fait < x.cible).length;
  function majPastilleObjectifs(n) {
    const b = $("btnObjectifs"); if (!b) return;
    let p = b.querySelector(".obj-nb");
    if (!n) { p?.remove(); return; }
    if (!p) { p = document.createElement("span"); p.className = "obj-nb"; b.appendChild(p); }
    p.textContent = n > 99 ? "99+" : n;
  }
  function boutonObjectifs() {
    if ($("btnObjectifs") || !$("btnTheme")) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "btnObjectifs"; b.className = "bouton-rond btn-objectifs"; b.title = "Mes objectifs"; b.setAttribute("aria-label", "Mes objectifs : tous les jeux");
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="10.5" cy="13.5" r="8"/><circle cx="10.5" cy="13.5" r="4.3"/><circle cx="10.5" cy="13.5" r="1.3" fill="currentColor" stroke="none"/>
      <g class="cible-fleche"><path d="M10.5 13.5 19.5 4.5"/><path d="M16 3.6l3.5.9.9 3.5"/><path d="M19.5 4.5l2.2-.4M19.5 4.5l.4-2.2"/></g></svg>`;
    $("btnTheme").before(b);
    b.addEventListener("click", ouvrirTableauObjectifs);
  }
  const tempsRestant = (fin) => { const ms = new Date(fin) - Date.now(); if (!(ms > 0)) return ""; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };
  function ligneObjectif(nom, val, but, fait, unite) {
    const p = Math.min(100, Math.round((val / but) * 100) || 0), v = unite === "secondes" ? `${Math.floor(val / 60)} / ${Math.floor(but / 60)} min` : `${Math.min(val, but)} / ${but}`;
    return `<li class="${fait ? "fait" : ""}"><span class="coche">${fait ? "✓" : ""}</span><div><b>${esc(nom)}</b><i style="--p:${p}%"></i></div><small>${v}</small></li>`;
  }
  function carteJeuObjectifs(id, d, hebdo) {
    const j = typeof trouverJeu === "function" ? trouverJeu(id) : null;
    const img = j?.image ? (typeof lien === "function" ? lien(j.image) : j.image) : "";
    const faits = (d?.objectifs || []).filter((o) => o.fait).length, total = (d?.objectifs || []).length;
    const c = window.BS_CADRES?.trouver?.(d?.cadre);
    return `<article class="to-carte${d?.complet ? " complet" : ""}" style="--p:${total ? faits / total * 100 : 0}">
      <a class="to-visuel" href="#/jeu/${esc(id)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}<span class="to-anneau"><b>${faits}/${total}</b></span></a>
      <div class="to-corps"><h3>${esc(j?.titre || JEUX_OBJECTIFS[id])}</h3>
        ${d ? `<ul class="to-liste">${d.objectifs.map((o) => ligneObjectif(o.nom, o.val, o.but, o.fait, o.type)).join("")}</ul>
        <p class="to-cadre${d.debloque ? " ok" : ""}">${d.debloque ? `Cadre « ${esc(c?.nom || "du jeu")} » débloqué` : `Cadre « ${esc(c?.nom || "du jeu")} » : ${d.jours} / ${d.jours_but} jours parfaits`}</p>` : `<p class="to-vide">Objectifs indisponibles pour l'instant.</p>`}
        ${hebdo ? `<div class="to-hebdo"><p>Semaine · skin « ${esc(hebdo.skin_nom)} »</p><ul class="to-liste">${hebdo.missions.map((o) => ligneObjectif(o.nom, o.val, o.but, o.fait, o.type)).join("")}</ul></div>` : ""}
        <a class="btn plein petit" href="#jouer-${esc(id)}">Jouer</a></div></article>`;
  }
  function carteCartes(t) {
    if (!t) return "";
    const j = typeof trouverJeu === "function" ? trouverJeu(ID_CARTES) : null, img = j?.image ? lien(j.image) : "";
    const jour = t.objectifs.filter((o) => o.type === "jour"), sem = t.objectifs.filter((o) => o.type === "semaine");
    const ok = (o) => o.gagne || o.fait >= o.cible, faits = jour.filter(ok).length;
    const li = (o) => ligneObjectif(o.titre + (o.boosters ? ` · +${o.boosters} booster${o.boosters > 1 ? "s" : ""}` : ""), o.fait, o.cible, ok(o));
    return `<article class="to-carte large${faits === jour.length ? " complet" : ""}" style="--p:${jour.length ? faits / jour.length * 100 : 0}">
      <a class="to-visuel" href="#/jeu/${ID_CARTES}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}<span class="to-anneau"><b>${faits}/${jour.length}</b></span></a>
      <div class="to-corps"><h3>${esc(j?.titre || "CARDS CENTER")}</h3>
        <div class="to-deux"><div><p class="to-sous">Aujourd'hui · encore ${tempsRestant(t.fin_jour)}</p><ul class="to-liste">${jour.map(li).join("")}</ul></div>
        <div><p class="to-sous">Cette semaine · encore ${tempsRestant(t.fin_semaine)}</p><ul class="to-liste">${sem.map(li).join("")}</ul></div></div>
        <a class="btn plein petit" href="#jouer-${ID_CARTES}">Ouvrir le CARDS CENTER</a></div></article>`;
  }
  async function ouvrirTableauObjectifs() {
    let dlg = $("tableauObjectifs");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.id = "tableauObjectifs"; dlg.className = "tableau-objectifs"; dlg.setAttribute("aria-labelledby", "toTitre");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target.closest("[data-recap]")) { dlg.close(); P.recapSemaine(true); return; } if (e.target === dlg || e.target.closest("[data-fermer]") || e.target.closest("a[href^='#']")) dlg.close(); });
    }
    const tete = (sous) => `<header class="to-tete"><div><p class="etiquette">Tous tes objectifs</p><h2 id="toTitre">Objectifs</h2><p class="to-resume">${sous}</p></div>
      <button class="bouton-rond" type="button" data-fermer aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>`;
    if (!connecte()) {
      dlg.innerHTML = tete("Connecte-toi pour suivre tes objectifs du jour, tes missions de la semaine et tes cadres à gagner.") + `<div class="to-connexion"><a class="btn plein" href="#/compte">Me connecter</a></div>`;
      if (!dlg.open) dlg.showModal(); return;
    }
    dlg.innerHTML = tete("Chargement de tes objectifs…") + `<div class="to-grille">${'<div class="to-carte fantome"></div>'.repeat(4)}</div>`;
    if (!dlg.open) dlg.showModal();
    const o = await lireTousObjectifs();
    const total = o.jeux.reduce((n, j) => n + (j.d?.objectifs?.length || 0), 0) + (o.cartes?.objectifs || []).filter((x) => x.type === "jour").length;
    const reste = resteDuJour(o); majPastilleObjectifs(reste);
    const fin = o.cartes?.fin_jour;
    const tri = o.jeux.slice().sort((a, b) => Number(!!a.d?.complet) - Number(!!b.d?.complet));
    const btnRecap = `<button class="btn petit" type="button" data-recap>📊 Ma semaine</button>`;
    dlg.innerHTML = tete(reste ? `<b>${total - reste} / ${total}</b> objectifs du jour réussis${fin ? ` · tout se renouvelle dans ${tempsRestant(fin)}` : ""}` : `<b>Tout est fait pour aujourd'hui.</b> Reviens demain pour de nouveaux objectifs.`)
      + `<div class="to-jauge" style="--p:${total ? (total - reste) / total * 100 : 0}%"><i></i></div><div class="to-actions">${btnRecap}</div>`
      + `<div class="to-grille">${carteCartes(o.cartes)}${tri.map((j) => carteJeuObjectifs(j.id, j.d, o.hebdo[j.id])).join("")}</div>`;
  }
  async function rafraichirPastilleObjectifs() {
    boutonObjectifs();
    if (!connecte()) { majPastilleObjectifs(0); return; }
    try { majPastilleObjectifs(resteDuJour(await lireTousObjectifs())); } catch (e) { console.warn(e); }
  }
  setInterval(() => { if (document.visibilityState === "visible") rafraichirPastilleObjectifs(); }, 5 * 60000);

  window.BS_PLATEFORME = {
    actif: () => actifs(),
    // Outils du site (ex. suivi GTA 6) : une sauvegarde privée par compte, dans la table « sauvegardes » (chacun ne voit que la sienne)
    connecte: () => connecte(),
    joueurId: () => session?.user?.id || null,
    async outilLire(nom) {
      if (!sb) { try { await window.demarrerComptes(); } catch {} }
      if (!connecte()) return null;
      const { data, error } = await sb.from("sauvegardes").select("donnees, maj").eq("joueur", session.user.id).eq("jeu", "outil:" + nom).maybeSingle();
      if (error) throw error;
      return data;
    },
    async outilEcrire(nom, donnees) {
      if (!connecte()) return false;
      const { error } = await sb.from("sauvegardes").upsert({ joueur: session.user.id, jeu: "outil:" + nom, donnees, maj: new Date().toISOString() });
      if (error) throw error;
      return true;
    },
    ouvrirObjectifs: () => ouvrirTableauObjectifs(),
    // Avant d'ouvrir un jeu : on remet la sauvegarde du joueur connecté
    async avantJeu(id) {
      if (partie) await this.apresJeu(partie.id);
      if (!actifs()) return;
      if (!sb) { try { await window.demarrerComptes(); } catch {} }
      try { rejoindreSalle(id); } catch (e) { console.warn(e); }
      setTimeout(() => this.envoyerPresence?.(true), 500);
      if (!connecte()) return;
      const cles = clesDuJeu(id);
      let restaure = {};
      try {
        const { data } = await sb.from("sauvegardes").select("donnees").eq("joueur", session.user.id).eq("jeu", id).maybeSingle();
        restaure = data?.donnees?.cles || {};
      } catch (e) { console.warn(e); }
      // On efface ce qu'un autre joueur aurait laissé sur cet appareil, puis on remet la partie de ce joueur
      const proprios = lireLS("bs-proprio-jeux", {});
      if (Object.keys(restaure).length || (proprios[id] && proprios[id] !== session.user.id)) {
        cles.forEach((k) => { if (!(k in restaure)) localStorage.removeItem(k); });
        Object.entries(restaure).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch {} cles.add(k); });
      }
      proprios[id] = session.user.id;
      try { localStorage.setItem("bs-proprio-jeux", JSON.stringify(proprios)); } catch {}
      partie = { id, avant: instantane(), cles, envoye: JSON.stringify(restaure), minuterie: setInterval(() => envoyerSauvegarde(false), 20000) };
      partie.chrono = demarrerChrono(id);
    },
    // Après le jeu (fermeture ou changement) : on envoie la progression
    async apresJeu(id) {
      quitterSalle();
      setTimeout(() => this.envoyerPresence?.(true), 400);
      if (!partie || partie.id !== id) return;
      clearInterval(partie.minuterie); clearInterval(partie.chrono);
      await new Promise((ok) => setTimeout(ok, 60)); // laisse le jeu finir d'écrire
      await envoyerSauvegarde(true);
      partie = null;
      setTimeout(() => this.verifierNouveautes?.(), 2500);
    },
    // Score : ordre "haut" (plus c'est grand mieux c'est) ou "bas" (golf)
    async score(valeur, o = {}) {
      const id = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || partie?.id;
      if (!id || !connecte() || !Number.isFinite(valeur)) return null;
      const ordre = ["haut", "bas"].includes(o.ordre) ? o.ordre : "haut";
      const { data, error } = await sb.rpc("envoyer_score", { p_jeu: id, p_score: valeur, p_ordre: ordre, p_libelle: String(o.libelle || "").slice(0, 20) });
      if (error) { console.warn(error); erreurScore(error); return null; }
      return data;
    },
    // Missions de la semaine et skins gagnés dans le jeu ouvert (null si on n'est pas connecté)
    async recompenses() {
      const id = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || partie?.id;
      if (!id || !connecte()) return null;
      const [h, j] = await Promise.all([sb.rpc("jeu_hebdo", { p_jeu: id }), sb.rpc("jeu_objectifs", { p_jeu: id })]);
      if (h.error) { console.warn(h.error); return null; }
      if (h.data && j.data) { h.data.jour = j.data; suivreObjectifs(id, j.data); }
      return h.data;
    },
    // Action propre à un jeu pour ses objectifs du jour (ex. une nuit terminée dans Zone 777)
    async evenement(type) {
      const id = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || partie?.id;
      if (!id || !connecte() || !JEUX_OBJECTIFS[id]) return null;
      const { data, error } = await sb.rpc("jeu_evenement", { p_jeu: id, p_type: String(type || "action").slice(0, 20) });
      if (error) { console.warn(error); return null; }
      suivreObjectifs(id, data); return data;
    },
    // Victoire : +1 au compteur du joueur (une seule fois par partie)
    async victoire() {
      const id = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || partie?.id;
      if (!id || !connecte()) return null;
      const k = "v-" + id, now = Date.now();
      if (this[k] && now - this[k] < 20000) return null;
      this[k] = now;
      const { data, error } = await sb.rpc("envoyer_score", { p_jeu: id, p_score: 1, p_ordre: "cumul", p_libelle: "victoires" });
      if (error) { console.warn(error); erreurScore(error); return null; }
      return data;
    },
    async classement(id) {
      if (!sb) return [];
      const { data, error } = await sb.from("scores").select("score, ordre, libelle, joueur, profils(pseudo, avatar)").eq("jeu", id).limit(100);
      if (error) { console.warn("Classement illisible", error); this.erreurClassement = error.message; return []; }
      this.erreurClassement = "";
      const ordre = data[0]?.ordre || "haut";
      return data.sort((a, b) => (ordre === "bas" ? a.score - b.score : b.score - a.score)).slice(0, 10);
    },
    async afficherClassement(id) {
      const zone = document.getElementById("classementJeu"); if (!zone || !actifs()) return;
      if (!sb) { try { await window.demarrerComptes(); } catch {} }
      afficherObjectifs(id).catch((e) => console.warn(e));
      const lignes = await this.classement(id);
      if (!document.body.contains(zone)) return;
      const moi = session?.user?.id, unite = uniteScore(lignes[0]);
      const medailles = ["🥇", "🥈", "🥉"];
      zone.innerHTML = `<div class="conteneur"><div class="classement">
        <div class="classement-tete"><div><p class="etiquette">${t("classement_etiquette")}</p><h2>${t("classement_titre")}</h2></div>${lignes.length ? `<span class="meta">${esc(unite)}</span>` : ""}</div>
        ${this.erreurClassement ? `<p class="alerte erreur">Classement indisponible : ${esc(this.erreurClassement)}</p>` : ""}
        ${lignes.length ? `<ol class="classement-liste">${lignes.map((l, i) => `<li class="${l.joueur === moi ? "moi" : ""}">
            <span class="rang">${medailles[i] || i + 1}</span>
            <img src="${esc(imageSure(l.profils?.avatar) || AVATARS[i % 12])}" alt="">
            <b><a class="lien-joueur" href="#/joueur/${esc(l.joueur)}">${esc(l.profils?.pseudo || "Joueur")}</a>${l.joueur === moi ? ` <small>· ${t("classement_toi")}</small>` : ""}</b>
            <span class="points">${esc(texteScore(l))}</span>${estModerateur() ? `<button class="lien-discret" type="button" data-retirer-score="${esc(l.joueur)}" data-jeu="${esc(id)}" title="Retirer ce score (modération)">×</button>` : ""}</li>`).join("")}</ol>` : `<p class="classement-vide">${t("classement_vide")}</p>`}
        ${session ? "" : `<a class="classement-connexion" href="#/compte">${t("classement_connexion")} ${I.droite}</a>`}
      </div></div>`;
    },
  };
  // =========================================================
  // Navigation : invitations, page Classements, profils publics
  // =========================================================
  const P = window.BS_PLATEFORME;
  const pret = async () => { if (!sb && actifs()) { try { await window.demarrerComptes(); } catch {} } return !!sb; };
  const nombre = (n) => Number(n).toLocaleString(window.BS_LOCALE || "fr-FR");
  const medaille = (i) => ["🥇", "🥈", "🥉"][i] || String(i + 1);
  const trier = (l) => l.sort((a, b) => ((a.ordre || "haut") === "bas" ? a.score - b.score : b.score - a.score));
  const uniteDe = uniteScore;
  const avatarSur = (p, i = 0) => imageSure(p?.avatar) || AVATARS[i % 12];
  const imgJeu = (j) => (j.image ? `<img src="${esc(lien(j.image))}" alt="" loading="lazy">` : `<span class="sans-image">${esc(initiales(j.titre))}</span>`);
  // Tous les scores, regroupés par jeu (le site est petit : une seule requête suffit)
  async function tousLesScores() {
    const { data, error } = await sb.from("scores").select("score, ordre, libelle, joueur, jeu, maj, profils(pseudo, avatar)").limit(2000);
    if (error) throw error;
    const parJeu = new Map();
    data.forEach((l) => { if (!parJeu.has(l.jeu)) parJeu.set(l.jeu, []); parJeu.get(l.jeu).push(l); });
    parJeu.forEach(trier);
    return parJeu;
  }
  // Semaine du lundi 0 h au dimanche 23 h 59 (heure de l'appareil)
  function semaine() {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const fin = new Date(d); fin.setDate(fin.getDate() + 7);
    const numero = Math.floor((d.getTime() - new Date(2024, 0, 1).getTime()) / (7 * 864e5) + .5);
    return { debut: d, fin, numero };
  }
  const reste = (fin) => {
    const ms = fin - Date.now(), j = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
    return j > 0 ? `${j} j ${h} h` : `${h} h ${Math.floor((ms % 36e5) / 6e4)} min`;
  };
  const ligneClassement = (l, i, moi) => `<li class="${l.joueur === moi ? "moi" : ""}">
    <span class="rang">${medaille(i)}</span><img src="${esc(avatarSur(l.profils, i))}" alt="">
    <b><a class="lien-joueur" href="#/joueur/${esc(l.joueur)}">${esc(l.profils?.pseudo || "Joueur")}</a>${l.joueur === moi ? ` <small>· ${t("classement_toi")}</small>` : ""}</b>
    <span class="points">${esc(texteScore(l))}</span></li>`;

  // Bandeau « Untel t'invite à jouer »
  P.afficherInvitation = async (de, j) => {
    if (!j || !(await pret())) return;
    try {
      const { data } = await sb.from("profils").select("pseudo, avatar").eq("id", de).maybeSingle();
      if (!data || !document.getElementById("bandeauInvitation")) return;
      $("invitationTexte").textContent = T("invite_bandeau", { pseudo: data.pseudo, jeu: j.titre });
      $("invitationAvatar").innerHTML = `<img src="${esc(avatarSur(data))}" alt="">`;
    } catch (e) { console.warn(e); }
  };

  // Page « Classements » : défi de la semaine + podium de chaque jeu
  P.afficherClassements = async () => {
    const zone = $("zoneClassements"); if (!zone) return;
    if (!(await pret())) return;
    let parJeu;
    try { parJeu = await tousLesScores(); } catch (e) { console.warn(e); zone.innerHTML = `<section class="section serree"><div class="conteneur"><p class="alerte erreur">${esc(T("classement_vide"))}</p></div></section>`; return; }
    if (!document.body.contains(zone)) return;
    const moi = session?.user?.id, jeux = [...(donnees.jeux || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const s = semaine(), defi = jeux.length ? jeux[s.numero % jeux.length] : null;
    let htmlDefi = "";
    if (defi) {
      const lignes = (parJeu.get(defi.id) || []).filter((l) => new Date(l.maj) >= s.debut).slice(0, 5);
      htmlDefi = `<section class="section serree"><div class="conteneur">
        <div class="defi" style="--c:${couleurJeu(defi)}" data-couleur="${esc(defi.id)}">
          <a class="defi-image" href="#/jeu/${esc(defi.id)}" aria-label="${esc(defi.titre)}">${imgJeu(defi)}</a>
          <div class="defi-corps">
            <p class="etiquette">${I.trophee}${t("defi_etiquette")} <span class="defi-reste">${t("defi_fin")} ${reste(s.fin)}</span></p>
            <h2>${esc(defi.titre)}</h2>
            <p>${t("defi_texte")}</p>
            ${lignes.length ? `<ol class="classement-liste">${lignes.map((l, i) => ligneClassement(l, i, moi)).join("")}</ol>` : `<p class="classement-vide">${t("defi_vide")}</p>`}
            <div class="boutons"><button class="btn plein grand" type="button" data-jouer="${esc(defi.id)}">${I.jouer}${t("defi_jouer")}</button>
            ${session ? "" : `<a class="btn grand" href="#/compte">${t("compte_connexion")}</a>`}</div>
          </div>
        </div></div></section>`;
    }
    const cartes = jeux.map((j) => {
      const l = parJeu.get(j.id) || [];
      return `<article class="carte-podium" style="--c:${couleurJeu(j)}" data-couleur="${esc(j.id)}">
        <a class="podium-tete" href="#/jeu/${esc(j.id)}"><span class="podium-image">${imgJeu(j)}</span><span><b>${esc(j.titre)}</b><small>${l.length ? esc(uniteDe(l[0])) : ""}</small></span></a>
        ${l.length ? `<ol class="classement-liste compacte">${l.slice(0, 3).map((x, i) => ligneClassement(x, i, moi)).join("")}</ol>` : `<p class="classement-vide">${t("classement_vide")}</p>`}
        <a class="lien-fleche" href="#/jeu/${esc(j.id)}">${t("classements_tout")} ${I.droite}</a>
      </article>`;
    }).join("");
    zone.innerHTML = htmlDefi + `<section class="section serree"><div class="conteneur">
      ${enteteSection(t("classement_etiquette"), t("classements_jeux_titre"))}
      <div class="grille-podiums">${cartes}</div>
      ${session ? "" : `<a class="classement-connexion" href="#/compte">${t("classement_connexion")} ${I.droite}</a>`}
    </div></section>`;
    (donnees.jeux || []).forEach(calculerCouleur);
  };

  // Profil public d'un joueur : avatar, pseudo, meilleurs scores et rang dans chaque jeu
  P.afficherJoueur = async (id) => {
    const zone = $("zoneJoueur"); if (!zone) return;
    const vide = (texte) => { zone.innerHTML = `<section class="entete-page centre"><div class="conteneur">${dessin("perdu", "dessin-404")}<p class="etiquette">${t("joueur_etiquette")}</p><h1>${texte}</h1><div class="boutons centre"><a class="btn plein" href="#/classements">${t("nav_classements")}</a></div></div></section>`; };
    if (!(await pret())) return vide(t("classements_off"));
    let p, parJeu;
    try {
      ({ data: p } = await sb.from("profils").select("pseudo, avatar, tag").eq("id", id).maybeSingle().then((r) => (r.error ? sb.from("profils").select("pseudo, avatar").eq("id", id).maybeSingle() : r)));
      parJeu = await tousLesScores();
    } catch (e) { console.warn(e); return vide(t("joueur_introuvable")); }
    if (!document.body.contains(zone)) return;
    if (!p) return vide(t("joueur_introuvable"));
    const lignes = [];
    parJeu.forEach((l, jeu) => { const i = l.findIndex((x) => x.joueur === id); const j = trouverJeu(jeu); if (i >= 0 && j) lignes.push({ j, l: l[i], rang: i, total: l.length }); });
    lignes.sort((a, b) => a.rang - b.rang || a.j.titre.localeCompare(b.j.titre, "fr"));
    const podiums = lignes.filter((x) => x.rang < 3).length, victoires = lignes.filter((x) => x.l.ordre === "cumul").reduce((n, x) => n + Number(x.l.score), 0);
    const moi = session?.user?.id === id;
    document.title = p.pseudo + " · " + (donnees.site?.nom || "");
    zone.innerHTML = `
  <section class="entete-page">
    <div class="conteneur profil-public">
      <span class="profil-public-avatar"><img src="${esc(avatarSur(p))}" alt=""></span>
      <div>
        <p class="etiquette">${t("joueur_etiquette")}</p>
        <h1>${esc(p.pseudo)}${p.tag ? `<small class="code-joueur">#${esc(p.tag)}</small>` : ""}</h1>
        <div class="chiffres">
          <div><b>${lignes.length}</b><small>${t("joueur_stat_jeux")}</small></div>
          <div><b>${podiums}</b><small>${t("joueur_stat_podiums")}</small></div>
          <div><b>${nombre(victoires)}</b><small>${t("joueur_stat_victoires")}</small></div>
        </div>
        <div class="boutons">${moi ? `<a class="btn" href="#/compte">${t("compte_etiquette")}</a><a class="btn" href="#/amis">${I.amis}${t("nav_amis")}</a>` : `<span id="boutonAmiProfil" data-joueur="${esc(id)}"></span>`}</div>
      </div>
    </div>
  </section>
  <section class="section serree"><div class="conteneur">
    <div id="badgesJoueur"></div>
    <p class="sous-titre">${t("joueur_jeux")}</p>
    ${lignes.length ? `<div class="liste-records">${lignes.map(({ j, l, rang, total }) => `
      <a class="record" href="#/jeu/${esc(j.id)}" style="--c:${couleurJeu(j)}" data-couleur="${esc(j.id)}">
        <span class="record-image">${imgJeu(j)}</span>
        <span class="record-texte"><b>${esc(j.titre)}</b><small>${esc(uniteDe(l))} : ${esc(texteScore(l))}</small></span>
        <span class="record-rang">${medaille(rang)}<small>${rang + 1}/${total}</small></span>
      </a>`).join("")}</div>` : `<p class="classement-vide">${t("joueur_vide")}</p>`}
  </div></section>`;
    (donnees.jeux || []).forEach(calculerCouleur);
    P.badgesHTML(id, parJeu).then((h) => { if ($("badgesJoueur")) $("badgesJoueur").innerHTML = h; });
    P.boutonAmi?.(id);
  };

  // =========================================================
  // Partie 3 : communauté (badges, réactions, livre d'or, notifications)
  // =========================================================
  const ordinal = (n) => { const o = n === 1 ? "1er" : n + "e"; return window.TR ? TR(o) : o; };
  const ilYa = (d) => {
    const s = (Date.now() - new Date(d).getTime()) / 1000;
    if (s < 60) return "à l'instant";
    if (s < 3600) return "il y a " + Math.floor(s / 60) + " min";
    if (s < 86400) return "il y a " + Math.floor(s / 3600) + " h";
    if (s < 7 * 86400) return "il y a " + Math.floor(s / 86400) + " j";
    return new Date(d).toLocaleDateString(window.BS_LOCALE || "fr-FR", { day: "numeric", month: "short" });
  };
  const jeuDuDefi = () => {
    const jeux = [...(donnees.jeux || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    return jeux.length ? jeux[semaine().numero % jeux.length] : null;
  };
  const estModerateur = () => !!session && !!donnees.contact?.email && session.user.email?.toLowerCase() === String(donnees.contact.email).trim().toLowerCase();

  // ---------- Badges (calculés à partir des classements, rien à installer) ----------
  const G = { // petits dessins au centre des badges
    etoile: '<path d="M12 4.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/>',
    grille: '<rect x="5" y="5" width="6" height="6" rx="1.5"/><rect x="13" y="5" width="6" height="6" rx="1.5"/><rect x="5" y="13" width="6" height="6" rx="1.5"/><rect x="13" y="13" width="6" height="6" rx="1.5"/>',
    pile: '<rect x="4" y="8" width="10" height="12" rx="2"/><path d="M8 5h9a2 2 0 0 1 2 2v10"/>',
    podium: '<path d="M4 19v-5h5v5M9 19V9h6v10M15 19v-7h5v7M3 19h18"/>',
    couronne: '<path d="M4 17 3 7l5 4 4-6 4 6 5-4-1 10z"/><path d="M5 20h14"/>',
    diamant: '<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M12 20 9 9l3-5 3 5z"/>',
    coupe: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
    flamme: '<path d="M12 21c-4 0-6-2.7-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 1.5-2 1.5-3 2 2 2.5 4.5 2.5 7 0 3.3-2 6-6 6z"/>',
    cible: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
    plume: '<path d="M20 4c-8 0-13 5-14 13l-2 3M20 4c0 7-5 12-12 12M9 13l4-4"/>',
    eclair: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>',
    lune: '<path d="M19 15.5A8 8 0 0 1 8.5 5a8 8 0 1 0 10.5 10.5z"/>',
    manette: '<path d="M7 9h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L14 15h-4l-1.6 1.8A3 3 0 0 1 3 15v-2a4 4 0 0 1 4-4z"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/>',
  };
  const BADGES = [
    ["premier", "Premier score", "Marque des points dans un jeu", "etoile", (c) => c.jeux >= 1],
    ["touche", "Touche-à-tout", "Sois classé dans 3 jeux différents", "grille", (c) => c.jeux >= 3],
    ["collection", "Collectionneur", "Sois classé dans tous les jeux du site", "pile", (c) => c.total > 0 && c.jeux >= c.total],
    ["podium", "Sur le podium", "Finis dans le top 3 d'un classement", "podium", (c) => c.podiums >= 1],
    ["champion", "Champion", "Sois 1er d'un classement", "couronne", (c) => c.premiers >= 1],
    ["legende", "Légende", "Sois 1er dans 3 classements", "diamant", (c) => c.premiers >= 3],
    ["victoire", "Première victoire", "Gagne une partie", "coupe", (c) => c.victoires >= 1],
    ["serie", "Inarrêtable", "Cumule 10 victoires", "flamme", (c) => c.victoires >= 10],
    ["defi", "Défi relevé", "Bats ton record sur le jeu du défi de la semaine", "cible", (c) => c.defi],
    ["plume", "Belle plume", "Écris dans un livre d'or", "plume", (c) => c.messages >= 1],
    ["habitue", "Habitué", "Sois classé dans 5 jeux différents", "manette", (c) => c.jeux >= 5],
    ["defijour", "Défi du jour", "Pose un score sur le jeu du défi du jour", "eclair", (c) => c.defiJour],
    ["nuit", "Oiseau de nuit", "Bats un record entre minuit et 5 h", "lune", (c) => c.nuit],
  ];
  function statsDe(id, parJeu, messages = 0) {
    const c = { jeux: 0, podiums: 0, premiers: 0, victoires: 0, defi: false, defiJour: false, nuit: false, messages, total: (donnees.jeux || []).length };
    const duJour = typeof jeuDuJour === "function" ? jeuDuJour(donnees.jeux || []) : null, minuit = new Date(); minuit.setHours(0, 0, 0, 0);
    const defi = jeuDuDefi(), debut = semaine().debut;
    parJeu.forEach((l, jeu) => {
      if (!trouverJeu(jeu)) return;
      const i = l.findIndex((x) => x.joueur === id); if (i < 0) return;
      c.jeux++; if (i < 3) c.podiums++; if (i === 0) c.premiers++;
      if (l[i].ordre === "cumul") c.victoires += Number(l[i].score) || 0;
      if (defi && jeu === defi.id && new Date(l[i].maj) >= debut) c.defi = true;
      if (duJour && jeu === duJour.id && new Date(l[i].maj) >= minuit) c.defiJour = true;
      const h = new Date(l[i].maj).getHours(); if (l[i].maj && h < 5) c.nuit = true;
    });
    return c;
  }
  const badgesDe = (c) => BADGES.map(([cle, nom, aide, dessin, test]) => ({ cle, nom, aide, dessin, obtenu: !!test(c) }));
  const htmlBadge = (b) => `<div class="badge-jeu ${b.obtenu ? "obtenu" : ""}" title="${esc(b.aide)}">
    <span class="badge-medaille"><svg viewBox="0 0 24 24" aria-hidden="true">${G[b.dessin]}</svg></span>
    <b>${esc(b.nom)}</b><small>${b.obtenu ? esc(b.aide) : esc(T("badges_aide")) + " · " + esc(b.aide)}</small></div>`;
  async function nbMessages(id) {
    try { const { count, error } = await sb.from("messages").select("id", { count: "exact", head: true }).eq("joueur", id); return error ? 0 : count || 0; } catch { return 0; }
  }
  P.badgesHTML = async (id, parJeu) => {
    const liste = badgesDe(statsDe(id, parJeu, await nbMessages(id)));
    return `<p class="sous-titre">${t("badges_titre")} <span class="meta">${liste.filter((b) => b.obtenu).length} / ${liste.length}</span></p><div class="grille-badges">${liste.map(htmlBadge).join("")}</div>`;
  };

  // ---------- Notifications (gardées sur l'appareil, par joueur) ----------
  const cleNotifs = () => "bs-notifs-" + (session?.user?.id || "");
  const lireNotifs = () => (session ? lireLS(cleNotifs(), []) : []);
  const ecrireNotifs = (l) => { try { localStorage.setItem(cleNotifs(), JSON.stringify(l.slice(0, 30))); } catch {} };
  function ajouterNotif(n) { if (!session) return; ecrireNotifs([{ ...n, date: Date.now(), lu: false }, ...lireNotifs()]); majCloche(); }
  const ICONES_NOTIF = { depasse: "⚡", record: "🎉", badge: "🏅", ami: "👋" };
  function majCloche() {
    const z = $("zoneNotifs"); if (!z) return;
    z.hidden = !(actifs() && session);
    const nb = lireNotifs().filter((n) => !n.lu).length;
    $("notifsNb").hidden = !nb; $("notifsNb").textContent = nb > 9 ? "9+" : nb;
    $("btnNotifs").setAttribute("aria-label", T("notifs_titre") + (nb ? ` (${nb})` : ""));
  }
  function ouvrirNotifs(ouvrir) {
    const p = $("panneauNotifs"); if (!p) return;
    p.hidden = !ouvrir; $("btnNotifs").setAttribute("aria-expanded", String(ouvrir));
    if (!ouvrir) return;
    const l = lireNotifs();
    p.innerHTML = `<p class="panneau-titre">${t("notifs_titre")}</p>` + (l.length ? `<ul>${l.map((n) => `<li class="${n.lu ? "" : "nouvelle"}"><a href="${esc(n.lien || "#/classements")}" data-fermer-notifs>
      <span class="notif-icone" aria-hidden="true">${ICONES_NOTIF[n.type] || "•"}</span><span><span class="notif-texte">${esc(n.texte)}</span><small>${ilYa(n.date)}</small></span></a></li>`).join("")}</ul>` : `<p class="panneau-vide">${t("notifs_vide")}</p>`);
    ecrireNotifs(l.map((n) => ({ ...n, lu: true }))); majCloche();
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("#btnNotifs")) { ouvrirNotifs($("panneauNotifs").hidden); return; }
    if (e.target.closest("[data-fermer-notifs]") || !e.target.closest("#panneauNotifs")) ouvrirNotifs(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("panneauNotifs")?.hidden) ouvrirNotifs(false); });
  addEventListener("hashchange", () => ouvrirNotifs(false));

  // Compare la situation actuelle à la dernière visite : dépassements et nouveaux badges
  let verification = null;
  async function verifierNouveautes() {
    if (!connecte() || verification) return;
    verification = (async () => {
      P.envoyerPresence?.(true); P.verifierAmis?.();
      const moi = session.user.id, parJeu = await tousLesScores();
      const rangs = {};
      parJeu.forEach((l, jeu) => { const i = l.findIndex((x) => x.joueur === moi); if (i >= 0 && trouverJeu(jeu)) rangs[jeu] = { rang: i + 1, devant: l.slice(0, i).map((x) => x.joueur) }; });
      const cleR = "bs-rangs-" + moi, avant = lireLS(cleR, null);
      if (avant) Object.entries(rangs).forEach(([jeu, r]) => {
        const a = avant[jeu]; if (!a || r.rang <= a.rang) return;
        const nouveau = r.devant.find((x) => !a.devant.includes(x)); if (!nouveau) return;
        const pseudo = parJeu.get(jeu).find((x) => x.joueur === nouveau)?.profils?.pseudo || "Quelqu'un";
        ajouterNotif({ type: "depasse", texte: T("notif_depasse", { pseudo, jeu: trouverJeu(jeu).titre, rang: ordinal(r.rang) }), lien: "#/jeu/" + jeu });
      });
      try { localStorage.setItem(cleR, JSON.stringify(rangs)); } catch {}
      const obtenus = badgesDe(statsDe(moi, parJeu, await nbMessages(moi))).filter((b) => b.obtenu);
      const cleB = "bs-badges-" + moi, avantB = lireLS(cleB, null);
      if (avantB) obtenus.filter((b) => !avantB.includes(b.cle)).forEach((b) => ajouterNotif({ type: "badge", texte: T("notif_badge", { badge: b.nom }), lien: "#/joueur/" + moi }));
      try { localStorage.setItem(cleB, JSON.stringify(obtenus.map((b) => b.cle))); } catch {}
    })().catch((e) => console.warn(e)).finally(() => { verification = null; });
    return verification;
  }
  P.verifierNouveautes = verifierNouveautes;
  P.majCloche = majCloche;

  // Nouveau record : message pendant la partie + notification
  const scoreOriginal = P.score;
  P.score = async function (valeur, o = {}) {
    const id = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || partie?.id;
    let avant = null;
    if (id && connecte()) { try { avant = (await sb.from("scores").select("score").eq("joueur", session.user.id).eq("jeu", id).maybeSingle()).data?.score ?? null; } catch {} }
    const res = await scoreOriginal.call(this, valeur, o);
    if (res !== null && res !== undefined && Number(res) === Number(valeur) && (avant === null || Number(avant) !== Number(valeur))) {
      const j = trouverJeu(id), texte = T("notif_record", { jeu: j?.titre || "", score: FORMATS[o.libelle] ? texteScore({ score: valeur, libelle: o.libelle }) : nombre(valeur) + (o.libelle ? " " + o.libelle : "") });
      notifier(texte, 4000); ajouterNotif({ type: "record", texte, lien: "#/jeu/" + id });
    }
    return res;
  };

  // ---------- Réactions et livre d'or (page d'un jeu) ----------
  const REACTIONS = [["aime", "❤️", "J'adore"], ["rire", "😂", "Trop drôle"], ["feu", "🔥", "Addictif"], ["wow", "😮", "Bluffant"], ["bravo", "👏", "Bravo"]];
  let avis = { jeu: null, reactions: [], messages: [], indispo: false, envoi: false, erreur: "" };
  function dessinerAvis() {
    const zone = $("avisJeu"); if (!zone || zone.dataset.jeu !== avis.jeu) return;
    const moi = session?.user?.id, modo = estModerateur();
    const compte = (e) => avis.reactions.filter((r) => r.emoji === e).length, mien = (e) => avis.reactions.some((r) => r.emoji === e && r.joueur === moi);
    zone.innerHTML = `<div class="conteneur"><div class="avis">
      <div class="classement-tete"><div><p class="etiquette">${t("avis_etiquette")}</p><h2>${t("avis_titre")}</h2></div></div>
      ${avis.indispo ? `<p class="classement-vide">${t("livre_indispo")}</p>` : `
      <p class="sous-titre">${t("avis_reagir")}</p>
      <div class="reactions" role="group" aria-label="${t("avis_reagir")}">${REACTIONS.map(([k, e, nom]) => `<button class="reaction" type="button" data-reaction="${k}" aria-pressed="${mien(k)}" title="${nom}"><span class="reaction-emoji" aria-hidden="true">${e}</span><b>${compte(k)}</b><small>${nom}</small></button>`).join("")}</div>
      <p class="sous-titre">${t("livre_titre")} <span class="meta">${avis.messages.length || ""}</span></p>
      ${session ? `<form class="livre-form" data-livre>
        <img src="${esc(avatarDe(profil))}" alt="">
        <div><textarea id="livreTexte" maxlength="280" rows="2" placeholder="${t("livre_placeholder")}" required></textarea>
        <div class="livre-bas"><small>${t("livre_regle")}</small><button class="btn plein petit" type="submit" ${avis.envoi ? "disabled" : ""}>${t("livre_envoyer")}</button></div>
        ${avis.erreur ? `<p class="alerte erreur">${esc(avis.erreur)}</p>` : ""}</div>
      </form>` : `<a class="classement-connexion" href="#/compte">${t("avis_connexion")} ${I.droite}</a>`}
      ${avis.messages.length ? `<ul class="livre">${avis.messages.map((m) => `<li>
        <img src="${esc(avatarSur(m.profils))}" alt="">
        <div><p class="livre-auteur"><a class="lien-joueur" href="#/joueur/${esc(m.joueur)}">${esc(m.profils?.pseudo || "Joueur")}</a><small>${ilYa(m.cree)}</small>
          ${m.joueur === moi || modo ? `<button class="lien-discret" type="button" data-supprimer-message="${esc(m.id)}">${t("livre_supprimer")}</button>` : ""}</p>
        <p class="livre-texte">${esc(m.texte)}</p></div></li>`).join("")}</ul>` : `<p class="classement-vide">${t("livre_vide")}</p>`}`}
    </div></div>`;
  }
  P.afficherAvis = async (id) => {
    if (!$("avisJeu") || !(await pret())) return;
    avis = { jeu: id, reactions: [], messages: [], indispo: false, envoi: false, erreur: "" };
    try {
      const [r, m] = await Promise.all([
        sb.from("reactions").select("joueur, emoji").eq("jeu", id).limit(2000),
        sb.from("messages").select("id, joueur, texte, cree, profils(pseudo, avatar)").eq("jeu", id).order("cree", { ascending: false }).limit(40),
      ]);
      if (r.error || m.error) throw r.error || m.error;
      avis.reactions = r.data; avis.messages = m.data;
    } catch (e) { console.warn("Livre d'or pas encore installé dans Supabase ?", e); avis.indispo = true; }
    dessinerAvis();
  };
  document.addEventListener("click", async (e) => {
    const r = e.target.closest("[data-reaction]");
    if (r && avis.jeu) {
      if (!session) { location.hash = "#/compte"; return; }
      const k = r.dataset.reaction, moi = session.user.id, deja = avis.reactions.some((x) => x.emoji === k && x.joueur === moi);
      avis.reactions = deja ? avis.reactions.filter((x) => !(x.emoji === k && x.joueur === moi)) : [...avis.reactions, { joueur: moi, emoji: k }];
      dessinerAvis();
      const q = deja ? sb.from("reactions").delete().eq("joueur", moi).eq("jeu", avis.jeu).eq("emoji", k) : sb.from("reactions").insert({ joueur: moi, jeu: avis.jeu, emoji: k });
      const { error } = await q; if (error) { console.warn(error); P.afficherAvis(avis.jeu); }
      return;
    }
    const sup = e.target.closest("[data-supprimer-message]");
    if (sup && avis.jeu) {
      const { error } = await sb.from("messages").delete().eq("id", sup.dataset.supprimerMessage);
      if (!error) { avis.messages = avis.messages.filter((m) => String(m.id) !== sup.dataset.supprimerMessage); dessinerAvis(); }
    }
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-livre]"); if (!f || !session) return;
    e.preventDefault();
    const texte = $("livreTexte").value.trim().slice(0, 280); if (!texte) return;
    avis.envoi = true; avis.erreur = ""; dessinerAvis();
    const { data, error } = await sb.from("messages").insert({ joueur: session.user.id, jeu: avis.jeu, texte }).select("id, joueur, texte, cree").single();
    avis.envoi = false;
    if (error) { avis.erreur = /row-level|policy|42501/i.test(error.message + error.code) ? T("livre_trop") : T("livre_indispo"); dessinerAvis(); $("livreTexte").value = texte; return; }
    avis.messages = [{ ...data, profils: { pseudo: profil.pseudo, avatar: avatarDe(profil) } }, ...avis.messages];
    dessinerAvis(); setTimeout(verifierNouveautes, 500);
  });

  // =========================================================
  // Amis : code Pseudo#1234, demandes, en ligne / vu il y a… / joue à…
  // =========================================================
  const codeAmi = (p) => (p?.pseudo || "Joueur") + (p?.tag ? "#" + p.tag : "");
  const EN_LIGNE = 2.5 * 60 * 1000;
  // Présence : envoyée toutes les minutes tant que le site est ouvert (et à chaque jeu ouvert/fermé)
  let derniereFois = 0, presenceKO = false;
  async function envoyerPresence(force) {
    if (!connecte() || presenceKO) return;
    if (!force && (document.hidden || Date.now() - derniereFois < 55000)) return;
    derniereFois = Date.now();
    const jeu = (typeof jeuActuel !== "undefined" && jeuActuel?.id) || null;
    const { error } = await sb.from("presences").upsert({ joueur: session.user.id, vu: new Date().toISOString(), jeu });
    if (error && /does not exist|PGRST205|42P01|relation/i.test(error.message + error.code)) presenceKO = true;
  }
  setInterval(() => envoyerPresence(false), 15000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) envoyerPresence(false); });
  P.envoyerPresence = envoyerPresence;

  // Toutes les relations du joueur connecté
  async function relations() {
    const moi = session.user.id;
    const { data, error } = await sb.from("amis").select("demandeur, receveur, statut, cree").or(`demandeur.eq.${moi},receveur.eq.${moi}`);
    if (error) throw error;
    const ids = [...new Set(data.map((r) => (r.demandeur === moi ? r.receveur : r.demandeur)))];
    let profils = [], presences = [];
    if (ids.length) {
      ({ data: profils } = await sb.from("profils").select("id, pseudo, avatar, tag").in("id", ids));
      ({ data: presences } = await sb.from("presences").select("joueur, vu, jeu").in("joueur", ids));
    }
    const P_ = new Map((profils || []).map((p) => [p.id, p])), PR = new Map((presences || []).map((p) => [p.joueur, p]));
    return data.map((r) => { const id = r.demandeur === moi ? r.receveur : r.demandeur; return { ...r, id, envoyee: r.demandeur === moi, profil: P_.get(id), presence: PR.get(id) }; });
  }
  P.relations = relations;

  let amisEtat = { recherche: "", resultats: null, erreur: "", indispo: false, liste: [] };
  const statutAmi = (pr) => {
    if (!pr?.vu) return { cls: "", texte: T("amis_jamais") };
    const enLigne = Date.now() - new Date(pr.vu).getTime() < EN_LIGNE, j = pr.jeu && trouverJeu(pr.jeu);
    if (enLigne && j) return { cls: "en-ligne", texte: T("amis_joue", { jeu: j.titre }), jeu: j };
    if (enLigne) return { cls: "en-ligne", texte: T("amis_en_ligne") };
    return { cls: "", texte: T("amis_vu") + " " + ilYa(pr.vu) };
  };
  const carteAmi = (r, actions) => {
    const p = r.profil || {}, st = r.statut === "accepte" ? statutAmi(r.presence) : null;
    return `<li class="ami ${st?.cls || ""}">
      <a class="ami-avatar" href="#/joueur/${esc(r.id)}"><img src="${esc(avatarSur(p))}" alt="">${st ? `<span class="point-statut" aria-hidden="true"></span>` : ""}</a>
      <div class="ami-texte"><a class="lien-joueur" href="#/joueur/${esc(r.id)}"><b>${esc(p.pseudo || "Joueur")}</b>${p.tag ? `<small>#${esc(p.tag)}</small>` : ""}</a>
        ${st ? `<span class="ami-statut">${esc(st.texte)}</span>` : ""}</div>
      <div class="ami-actions">${actions(st)}</div></li>`;
  };
  function dessinerAmis() {
    const zone = $("zoneAmis"); if (!zone) return;
    if (!session) { zone.innerHTML = `<section class="section serree"><div class="conteneur"><a class="classement-connexion" href="#/compte">${t("amis_connexion")} ${I.droite}</a></div></section>`; return; }
    if (amisEtat.indispo) { zone.innerHTML = `<section class="section serree"><div class="conteneur"><p class="classement-vide">${t("amis_indispo")}</p></div></section>`; return; }
    const L = amisEtat.liste, amis = L.filter((r) => r.statut === "accepte").sort((a, b) => new Date(b.presence?.vu || 0) - new Date(a.presence?.vu || 0));
    const recues = L.filter((r) => r.statut === "attente" && !r.envoyee), envoyees = L.filter((r) => r.statut === "attente" && r.envoyee);
    const etatDe = (id) => { const r = L.find((x) => x.id === id); return !r ? "" : r.statut === "accepte" ? "ami" : r.envoyee ? "envoyee" : "recue"; };
    zone.innerHTML = `<section class="section serree"><div class="conteneur amis-grille">
      <div class="amis-colonne">
        <div class="carte-amis mon-code"><p class="sous-titre">${t("amis_mon_code")}</p>
          <div class="code-ligne"><b>${esc(codeAmi(profil))}</b><button class="btn petit" type="button" data-copier="${esc(codeAmi(profil))}">${I.copie}${t("amis_copier")}</button></div></div>
        <form class="carte-amis" data-chercher-ami>
          <label class="champ-recherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="rechercheAmi" placeholder="${t("amis_recherche")}" value="${esc(amisEtat.recherche)}" autocomplete="off"></label>
          <button class="btn plein" type="submit">${t("amis_chercher")}</button>
          ${amisEtat.erreur ? `<p class="alerte erreur">${esc(amisEtat.erreur)}</p>` : ""}
          ${amisEtat.resultats ? (amisEtat.resultats.length ? `<ul class="liste-amis">${amisEtat.resultats.map((p) => carteAmi({ id: p.id, profil: p }, () => {
            const e = etatDe(p.id);
            return e === "ami" ? `<span class="meta">${t("amis_deja")}</span>` : e === "envoyee" ? `<span class="meta">${t("amis_envoyee")}</span>` : e === "recue" ? `<button class="btn plein petit" type="button" data-accepter-ami="${esc(p.id)}">${t("amis_accepter")}</button>` : `<button class="btn plein petit" type="button" data-ajouter-ami="${esc(p.id)}">${I.amis}${t("amis_ajouter")}</button>`;
          })).join("")}</ul>` : `<p class="classement-vide">${t("amis_aucun_resultat")}</p>`) : ""}
        </form>
        ${recues.length ? `<div class="carte-amis"><p class="sous-titre">${t("amis_recues")} <span class="meta">${recues.length}</span></p><ul class="liste-amis">${recues.map((r) => carteAmi(r, () => `<button class="btn plein petit" type="button" data-accepter-ami="${esc(r.id)}">${t("amis_accepter")}</button><button class="lien-discret" type="button" data-retirer-ami="${esc(r.id)}">${t("amis_refuser")}</button>`)).join("")}</ul></div>` : ""}
        ${envoyees.length ? `<div class="carte-amis"><p class="sous-titre">${t("amis_envoyees")}</p><ul class="liste-amis">${envoyees.map((r) => carteAmi(r, () => `<button class="lien-discret" type="button" data-retirer-ami="${esc(r.id)}">${t("amis_annuler")}</button>`)).join("")}</ul></div>` : ""}
      </div>
      <div class="carte-amis"><p class="sous-titre">${t("amis_liste")} <span class="meta">${amis.length || ""}</span></p>
        ${amis.length ? `<ul class="liste-amis">${amis.map((r) => carteAmi(r, (st) => `${st?.jeu ? `<button class="btn plein petit" type="button" data-jouer="${esc(st.jeu.id)}">${I.jouer}${t("amis_rejoindre")}</button>` : ""}<button class="lien-discret" type="button" data-retirer-ami="${esc(r.id)}" data-confirmer>${t("amis_retirer")}</button>`)).join("")}</ul>` : `<p class="classement-vide">${t("amis_vide")}</p>`}
      </div>
    </div></section>`;
  }
  async function chargerAmis() {
    try { amisEtat.liste = await relations(); amisEtat.indispo = false; }
    catch (e) { console.warn("Amis pas encore installés dans Supabase ?", e); amisEtat.indispo = true; }
  }
  PAGES.amis = () => `<section class="entete-page"><div class="conteneur entete-illu"><div><p class="etiquette">${t("amis_etiquette")}</p><h1>${t("amis_titre")}</h1><p class="accroche">${t("amis_texte")}</p></div>${dessin("partager", "entete-dessin")}</div></section>
    <div id="zoneAmis"><section class="section serree"><div class="conteneur"><div class="chargement-zone"><span class="roue" aria-hidden="true"></span></div></div></section></div>`;
  let minuterieAmis = null;
  P.afficherAmis = async () => {
    clearInterval(minuterieAmis);
    if (!(await pret())) { dessinerAmis(); return; }
    if (session) { envoyerPresence(true); await chargerAmis(); }
    dessinerAmis();
    // Rafraîchit les statuts toutes les 30 s tant que la page est ouverte
    minuterieAmis = setInterval(async () => { if (pageActuelle !== "amis") return clearInterval(minuterieAmis); if (document.hidden || document.activeElement?.id === "rechercheAmi") return; await chargerAmis(); dessinerAmis(); }, 30000);
  };
  async function chercher(q) {
    q = q.trim(); amisEtat.recherche = q; amisEtat.erreur = "";
    const m = q.match(/^(.*?)#\s*(\d{4})$/);
    if (!m) { amisEtat.resultats = null; amisEtat.erreur = "Tape le code complet, par exemple Lina#4821 ou #4821."; return; }
    let req = sb.from("profils").select("id, pseudo, avatar, tag").eq("tag", m[2]).neq("id", session.user.id).limit(20);
    if (m[1].trim()) req = req.ilike("pseudo", m[1].trim().replace(/[%_]/g, ""));
    const { data, error } = await req;
    if (error) { amisEtat.resultats = null; amisEtat.erreur = T("amis_indispo"); return; }
    amisEtat.resultats = data;
  }
  async function ajouterAmi(id) {
    const moi = session.user.id;
    // S'il nous avait déjà demandé, on accepte directement
    const inverse = amisEtat.liste.find((r) => r.id === id && !r.envoyee && r.statut === "attente");
    const { error } = inverse ? await sb.from("amis").update({ statut: "accepte" }).eq("demandeur", id).eq("receveur", moi)
      : await sb.from("amis").insert({ demandeur: moi, receveur: id });
    if (error && !/duplicate|23505/i.test(error.message + error.code)) { notifier(T("amis_indispo")); return false; }
    return true;
  }
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-chercher-ami]"); if (!f || !session) return;
    e.preventDefault(); await chercher($("rechercheAmi").value); dessinerAmis(); $("rechercheAmi")?.focus();
  });
  document.addEventListener("click", async (e) => {
    const aj = e.target.closest("[data-ajouter-ami]"), ac = e.target.closest("[data-accepter-ami]"), re = e.target.closest("[data-retirer-ami]");
    if (!(aj || ac || re)) return;
    if (!session) { location.hash = "#/compte"; return; }
    const moi = session.user.id;
    if (aj) { if (await ajouterAmi(aj.dataset.ajouterAmi)) notifier(T("amis_envoyee")); }
    if (ac) await sb.from("amis").update({ statut: "accepte" }).eq("demandeur", ac.dataset.accepterAmi).eq("receveur", moi);
    if (re) {
      if (re.hasAttribute("data-confirmer") && !confirm(T("amis_retirer") + " ?")) return;
      const id = re.dataset.retirerAmi;
      await sb.from("amis").delete().or(`and(demandeur.eq.${moi},receveur.eq.${id}),and(demandeur.eq.${id},receveur.eq.${moi})`);
    }
    if ($("zoneAmis")) { await chargerAmis(); dessinerAmis(); }
    if ($("boutonAmiProfil")) P.boutonAmi?.($("boutonAmiProfil").dataset.joueur);
  });
  // Bouton « Ajouter en ami » sur un profil public
  P.boutonAmi = async (id) => {
    const z = $("boutonAmiProfil"); if (!z) return;
    if (!session || session.user.id === id) { z.innerHTML = ""; return; }
    try { amisEtat.liste = await relations(); } catch { z.innerHTML = ""; return; }
    const r = amisEtat.liste.find((x) => x.id === id);
    z.innerHTML = !r ? `<button class="btn plein" type="button" data-ajouter-ami="${esc(id)}">${I.amis}${t("amis_ajouter")}</button>`
      : r.statut === "accepte" ? `<span class="pastille-joueurs">${I.amis}${t("amis_deja")}</span>`
      : r.envoyee ? `<span class="pastille-joueurs">${t("amis_envoyee")}</span>`
      : `<button class="btn plein" type="button" data-accepter-ami="${esc(id)}">${t("amis_accepter")}</button>`;
  };
  // Notifications : nouvelle demande reçue, demande acceptée
  P.verifierAmis = async () => {
    if (!connecte()) return;
    let L; try { L = await relations(); } catch { return; }
    const moi = session.user.id, cle = "bs-amis-" + moi, avant = lireLS(cle, null);
    const etat = Object.fromEntries(L.map((r) => [r.id, r.statut + (r.envoyee ? ":e" : ":r")]));
    if (avant) L.forEach((r) => {
      const a = avant[r.id], nom = r.profil?.pseudo || "Quelqu'un";
      if (r.statut === "attente" && !r.envoyee && !a) ajouterNotif({ type: "ami", texte: T("notif_demande", { pseudo: nom }), lien: "#/amis" });
      if (r.statut === "accepte" && a === "attente:e") ajouterNotif({ type: "ami", texte: T("notif_accepte", { pseudo: nom }), lien: "#/amis" });
    });
    try { localStorage.setItem(cle, JSON.stringify(etat)); } catch {}
  };

  // =========================================================
  // Design : activité en direct (accueil) et chiffres de la fiche d'un jeu
  // =========================================================
  const phrase = (cle, v) => {
    // Les noms passent en gras, le reste du texte reste échappé
    let html = esc(T(cle, { joueur: "\u0001", jeu: "\u0002", score: "\u0003" }));
    return html.replace("\u0001", `<b>${esc(v.joueur)}</b>`).replace("\u0002", `<b>${esc(v.jeu)}</b>`).replace("\u0003", esc(v.score || ""));
  };
  let minuterieDirect = null;
  P.afficherActivite = async () => {
    clearInterval(minuterieDirect);
    const zone = $("activiteDirect"); if (!zone || !(await pret())) return;
    const jeux = new Map((donnees.jeux || []).map((j) => [j.id, j]));
    let evts = [];
    try {
      const [sc, ms] = await Promise.all([
        sb.from("scores").select("score, ordre, libelle, jeu, maj, profils(pseudo)").order("maj", { ascending: false }).limit(8),
        sb.from("messages").select("jeu, cree, profils(pseudo)").order("cree", { ascending: false }).limit(4),
      ]);
      (sc.data || []).forEach((l) => jeux.has(l.jeu) && evts.push({ d: l.maj, jeu: l.jeu, html: phrase("direct_record", { joueur: l.profils?.pseudo || "Quelqu'un", jeu: jeux.get(l.jeu).titre, score: texteScore(l) }) }));
      (ms.data || []).forEach((l) => jeux.has(l.jeu) && evts.push({ d: l.cree, jeu: l.jeu, html: phrase("direct_avis", { joueur: l.profils?.pseudo || "Quelqu'un", jeu: jeux.get(l.jeu).titre }) }));
    } catch (e) { console.warn(e); return; }
    if (!document.body.contains(zone) || !evts.length) return;
    evts = evts.sort((a, b) => new Date(b.d) - new Date(a.d)).slice(0, 8);
    let i = 0;
    const montrer = () => {
      const e = evts[i % evts.length]; i++;
      zone.innerHTML = `<span class="direct-point" aria-hidden="true"></span><a class="direct-texte" href="#/jeu/${esc(e.jeu)}"><span>${e.html}</span><small>${esc(ilYa(e.d))}</small></a>`;
    };
    montrer(); zone.hidden = false;
    if (evts.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) minuterieDirect = setInterval(() => { if (!document.body.contains(zone)) return clearInterval(minuterieDirect); montrer(); }, 4800);
  };
  // ---------- Fil d'activité en direct : une petite carte en bas de l'écran, sur toutes les pages ----------
  const fil = { evts: [], i: 0, vu: 0, minuterie: null, sondage: null, ferme: false };
  try { fil.ferme = sessionStorage.getItem("bs-fil-ferme") === "1"; } catch {}
  const iconeEvt = { record: "🏆", avis: "💬", top: "👑" };
  function carteFil(e) {
    let el = $("filDirect");
    if (!el) {
      el = document.createElement("aside"); el.id = "filDirect"; el.className = "fil-direct"; el.setAttribute("aria-live", "polite"); el.setAttribute("aria-label", "Activité en direct");
      document.body.appendChild(el);
      el.addEventListener("click", (ev) => { if (ev.target.closest("[data-fil-fermer]")) { ev.preventDefault(); fil.ferme = true; try { sessionStorage.setItem("bs-fil-ferme", "1"); } catch {} el.classList.remove("visible"); clearTimeout(fil.minuterie); } });
    }
    const j = (donnees.jeux || []).find((x) => x.id === e.jeu), img = j?.image ? (typeof lien === "function" ? lien(j.image) : j.image) : "";
    el.innerHTML = `<a class="fil-carte${e.neuf ? " neuf" : ""}" href="#/jeu/${esc(e.jeu)}">
      <span class="fil-visuel">${img ? `<img src="${esc(img)}" alt="">` : ""}<i>${iconeEvt[e.type] || "⚡"}</i></span>
      <span class="fil-texte"><small><span class="fil-point"></span>${e.neuf ? "À l'instant" : "En direct"} · ${esc(ilYa(e.d))}</small><b>${e.html}</b></span></a>
      <button class="fil-fermer" type="button" data-fil-fermer aria-label="Masquer l'activité">×</button>`;
    el.classList.remove("visible"); void el.offsetWidth; el.classList.add("visible");
  }
  function boucleFil() {
    clearTimeout(fil.minuterie);
    if (fil.ferme || !fil.evts.length) return;
    const el = $("filDirect"), bloque = document.getElementById("lecteur")?.open || document.hidden || document.documentElement.classList.contains("g6-fige");
    if (!bloque) { carteFil(fil.evts[fil.i % fil.evts.length]); fil.i++; }
    fil.minuterie = setTimeout(() => { $("filDirect")?.classList.remove("visible"); fil.minuterie = setTimeout(boucleFil, 9000); }, 6500);
  }
  async function chargerFil() {
    if (!(await pret())) return;
    const jeux = new Map((donnees.jeux || []).map((j) => [j.id, j])), evts = [];
    try {
      const [sc, ms] = await Promise.all([
        sb.from("scores").select("score, ordre, libelle, jeu, maj, profils(pseudo)").order("maj", { ascending: false }).limit(12),
        sb.from("messages").select("jeu, cree, profils(pseudo)").order("cree", { ascending: false }).limit(5),
      ]);
      (sc.data || []).forEach((l) => jeux.has(l.jeu) && evts.push({ type: "record", d: l.maj, jeu: l.jeu, html: phrase("direct_record", { joueur: l.profils?.pseudo || "Quelqu'un", jeu: jeux.get(l.jeu).titre, score: texteScore(l) }) }));
      (ms.data || []).forEach((l) => jeux.has(l.jeu) && evts.push({ type: "avis", d: l.cree, jeu: l.jeu, html: phrase("direct_avis", { joueur: l.profils?.pseudo || "Quelqu'un", jeu: jeux.get(l.jeu).titre }) }));
    } catch (e) { console.warn(e); return; }
    evts.sort((a, b) => new Date(b.d) - new Date(a.d));
    const dernier = evts[0] ? +new Date(evts[0].d) : 0;
    const nouveaux = fil.vu ? evts.filter((e) => +new Date(e.d) > fil.vu).map((e) => ({ ...e, neuf: true })) : [];
    fil.vu = Math.max(fil.vu, dernier);
    const premier = !fil.evts.length;
    fil.evts = [...nouveaux, ...evts.slice(0, 10)]; fil.i = 0;
    if (nouveaux.length || premier) { clearTimeout(fil.minuterie); fil.minuterie = setTimeout(boucleFil, premier ? 5000 : 300); }
  }
  P.demarrerFil = () => { if (fil.sondage || matchMedia("(prefers-reduced-motion: reduce)").matches) return; chargerFil(); fil.sondage = setInterval(() => { if (!document.hidden) chargerFil(); }, 60000); };
  P.montrerFil = (evts) => { fil.ferme = false; fil.evts = evts; fil.i = 0; boucleFil(); }; // aussi utilisé pour les démos
  // Classement du jour pour le défi de l'accueil : les meilleurs scores posés depuis minuit
  P.defiDuJour = async (id) => {
    const zone = $("defiJourListe"); if (!zone || !(await pret())) return;
    const minuit = new Date(); minuit.setHours(0, 0, 0, 0);
    try {
      const { data, error } = await sb.from("scores").select("joueur, score, ordre, libelle, maj, profils(pseudo, avatar)").eq("jeu", id).gte("maj", minuit.toISOString()).limit(50);
      if (error) throw error;
      if (!document.body.contains(zone)) return;
      const l = trier(data || []).slice(0, 5);
      if (!l.length) { zone.innerHTML = `<p class="defi-jour-vide">Personne n'a encore relevé le défi aujourd'hui. Prends la première place !</p>`; return; }
      const moi = session?.user?.id;
      zone.innerHTML = `<p class="defi-jour-titre">Classement du jour</p><ol>${l.map((x, i) => `<li class="${x.joueur === moi ? "moi" : ""}"><span class="rang">${["🥇", "🥈", "🥉"][i] || i + 1}</span><img src="${esc(imageSure(x.profils?.avatar) || AVATARS[0])}" alt=""><a href="#/joueur/${esc(x.joueur)}">${esc(x.profils?.pseudo || "Joueur")}</a><b>${esc(texteScore(x))}</b></li>`).join("")}</ol>`;
    } catch (e) { console.warn(e); zone.innerHTML = `<p class="defi-jour-vide">Le classement du jour est indisponible pour l'instant.</p>`; }
  };
  // ---------- « Ta semaine » : le récap animé des 7 derniers jours (auto le lundi, sinon depuis le panneau Objectifs) ----------
  const numSemaine = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  P.recapSemaine = async (force) => {
    if (!(await pret()) || !connecte()) return;
    const moi = session.user.id, cle = "bs-recap-" + moi, sem = numSemaine();
    if (!force && lireLS(cle, "") === sem) return;
    const depuis = new Date(Date.now() - 7 * 864e5);
    let mes = [];
    try { const { data } = await sb.from("scores").select("jeu, score, ordre, libelle, maj").eq("joueur", moi); mes = (data || []).filter((x) => new Date(x.maj) >= depuis && trouverJeu(x.jeu)); } catch (e) { console.warn(e); return; }
    if (!force) { try { localStorage.setItem(cle, JSON.stringify(sem)); } catch {} if (!mes.length) return; }
    const lignes = await Promise.all(mes.map(async (x) => {
      let rang = null;
      try { const { data } = await sb.from("scores").select("joueur, score, ordre").eq("jeu", x.jeu).limit(300); const l = trier(data || []); const i = l.findIndex((y) => y.joueur === moi); if (i >= 0) rang = i + 1; } catch {}
      return { ...x, rang, j: trouverJeu(x.jeu) };
    }));
    lignes.sort((a, b) => (a.rang || 999) - (b.rang || 999));
    const meilleur = lignes[0];
    let nbBadges = 0; try { const parJeu = new Map(); await Promise.all((donnees.jeux || []).map(async (j) => { const { data } = await sb.from("scores").select("joueur, score, ordre, maj").eq("jeu", j.id).limit(300); parJeu.set(j.id, trier(data || [])); })); nbBadges = badgesDe(statsDe(moi, parJeu, await nbMessages(moi))).filter((b) => b.obtenu).length; } catch {}
    let dlg = $("recapSemaine");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "recapSemaine"; dlg.className = "recap"; document.body.appendChild(dlg); dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-fermer]")) dlg.close(); }); }
    const pseudo = profil?.pseudo || "Joueur";
    const recap = `Ma semaine sur BS arcade center : ${lignes.length} record${lignes.length > 1 ? "s" : ""} battu${lignes.length > 1 ? "s" : ""}${meilleur?.rang ? `, ${ordinal(meilleur.rang)} sur ${meilleur.j.titre}` : ""}. Viens me battre !`;
    const texte = window.TR ? TR(recap) : recap;
    dlg.innerHTML = `<button class="bouton-rond recap-fermer" type="button" data-fermer aria-label="Fermer">×</button>
      <div class="recap-scene r1"><p>Ta semaine, ${esc(pseudo)}</p><b class="recap-grand">${lignes.length}</b><span>record${lignes.length > 1 ? "s" : ""} battu${lignes.length > 1 ? "s" : ""} en 7 jours</span></div>
      ${meilleur?.rang ? `<div class="recap-scene r2" style="--c:var(--rose)"><p>Ton plus beau coup</p><b class="recap-moyen">${ordinal(meilleur.rang)}</b><span>sur ${esc(meilleur.j.titre)} · ${esc(texteScore(meilleur))}</span></div>` : ""}
      ${lignes.length ? `<ul class="recap-liste">${lignes.slice(0, 5).map((x, i) => `<li style="--i:${i}"><img src="${esc(lien(x.j.image || ""))}" alt=""><span>${esc(x.j.titre)}</span><b>${esc(texteScore(x))}</b><em>${x.rang ? ordinal(x.rang) : "–"}</em></li>`).join("")}</ul>` : `<p class="recap-vide">Pas de record cette semaine. La salle t'attend !</p>`}
      <div class="recap-scene r3"><p>Badges</p><b class="recap-moyen">${nbBadges} / ${BADGES.length}</b></div>
      <div class="recap-actions"><button class="btn plein" type="button" data-partager-recap>Partager ma semaine</button><a class="btn" href="#/jeux" data-fermer>Jouer</a></div>`;
    dlg.querySelector("[data-partager-recap]").onclick = async () => { try { if (navigator.share) await navigator.share({ text: texte, url: location.origin + location.pathname }); else { await navigator.clipboard.writeText(texte + " " + location.origin + location.pathname); notifier("Récap copié : colle-le à tes potes !"); } } catch {} };
    if (!dlg.open) dlg.showModal();
  };
  P.statsJeu = async (id) => {
    const zone = $("jeuChiffres"); if (!zone) return;
    const dd = zone.querySelectorAll("dd");
    if (!(await pret())) { zone.hidden = true; return; }
    try {
      const [sc, re] = await Promise.all([
        sb.from("scores").select("score, ordre, libelle, profils(pseudo)", { count: "exact" }).eq("jeu", id).limit(200),
        sb.from("reactions").select("emoji", { count: "exact", head: true }).eq("jeu", id),
      ]);
      if (!document.body.contains(zone)) return;
      const l = trier(sc.data || []), top = l[0];
      dd[0].innerHTML = top ? `${esc(texteScore(top))}<small>${esc(top.profils?.pseudo || "")}</small>` : `<small class="vide">${t("jeu_stat_aucun")}</small>`;
      dd[1].textContent = nombre(sc.count ?? l.length);
      dd[2].textContent = nombre(re.count || 0);
    } catch (e) { console.warn(e); zone.hidden = true; }
  };

  // =========================================================
  // Jeu de cartes « Carte Grise » : boosters (5 par heure, comptés par le serveur) et garages
  // =========================================================
  P.tcg = async (action, a = {}) => {
    if (!(await pret()) || !connecte()) return null;
    const err = (e) => ({ erreur: String(e?.message || e || "erreur") });
    try {
      if (action === "etat") { const { data, error } = await sb.rpc("tcg_etat"); return error ? err(error) : data; }
      if (action === "ouvrir") { const { data, error } = await sb.rpc("tcg_ouvrir", { p_serie: [1, 2, 3].includes(Number(a.serie)) ? Number(a.serie) : 1 }); return error ? err(error) : { cartes: data }; }
      if (action === "combat") {
        const { data, error } = await sb.rpc("tcg_combat", { p_deck: (a.deck || []).map(String).slice(0, 5), p_adv: a.adversaire || null, p_bot: Number(a.bot) || 1 });
        return error ? err(error) : data;
      }
      if (action === "depart") { const { data, error } = await sb.rpc("tcg_depart"); return error ? err(error) : { course: data }; }
      if (action === "arrivee") { const { data, error } = await sb.rpc("tcg_arrivee", { p_course: a.course, p_place: a.place }); return error ? err(error) : data; }
      if (action === "amis") {
        const L = await relations();
        return { amis: L.filter((r) => r.statut === "accepte" && r.profil).map((r) => ({ id: r.id, pseudo: r.profil.pseudo, avatar: imageSure(r.profil.avatar) || "", tag: r.profil.tag || "" })) };
      }
      if (action === "echanges") {
        const moi = session.user.id;
        const { data, error } = await sb.from("tcg_echanges").select("id, de, a, donne, recoit, statut, cree").eq("statut", "attente").order("cree", { ascending: false }).limit(100);
        if (error) return err(error);
        const ids = [...new Set(data.flatMap((e) => [e.de, e.a]).filter((x) => x !== moi))];
        const { data: pr } = ids.length ? await sb.from("profils").select("id, pseudo").in("id", ids) : { data: [] };
        const noms = Object.fromEntries((pr || []).map((p) => [p.id, p.pseudo]));
        return { moi, echanges: data.map((e) => ({ ...e, recu: e.a === moi, autre: noms[e.a === moi ? e.de : e.a] || "Joueur" })) };
      }
      if (action === "proposer") { const { data, error } = await sb.rpc("tcg_proposer", { p_a: a.a, p_donne: a.donne, p_recoit: a.recoit }); return error ? err(error) : { id: data }; }
      if (action === "repondre") { const { error } = await sb.rpc("tcg_repondre", { p_id: a.id, p_accepte: !!a.accepte }); return error ? err(error) : { ok: true }; }
      if (["boite", "objectifs", "ligue", "cadres"].includes(action)) {
        const fn = { boite: "tcg_boite_lire", objectifs: "tcg_objectifs", ligue: "tcg_ligue", cadres: "tcg_cadres_lire" }[action];
        const { data, error } = await sb.rpc(fn);
        if (error) return err(error);
        if (action === "ligue" && data?.joueurs) data.joueurs.forEach((j) => (j.avatar = imageSure(j.avatar)));
        if (action === "cadres" && data) data.avatar = imageSure(data.avatar);
        return data;
      }
      if (action === "poussiere_booster") { const { data, error } = await sb.rpc("tcg_poussiere_booster", { p_n: Math.max(1, Number(a.n) || 1) }); return error ? err(error) : data; }
      if (action === "poussiere_etoile") { const { data, error } = await sb.rpc("tcg_poussiere_etoile", { p_carte: String(a.carte || "") }); return error ? err(error) : data; }
      if (action === "recycler") { const { data, error } = await sb.rpc("tcg_recycler", { p_carte: a.carte ? String(a.carte) : null }); return error ? err(error) : data; }
      if (action === "recuperer") { const { data, error } = await sb.rpc("tcg_recuperer", { p_id: a.id ? Number(a.id) : null }); return error ? err(error) : data; }
      if (action === "equiper") {
        const { data, error } = await sb.rpc("tcg_equiper", { p_cadre: a.cadre ? String(a.cadre) : null });
        if (error) return err(error);
        await lireProfil(); partagerProfil();
        return { avatar: imageSure(data?.avatar) };
      }
      if (action === "classement") {
        const v = await sb.from("tcg_valeurs").select("carte").limit(1);
        if (v.error || !v.data?.length) return { pasActive: true };
        const { data, error } = await sb.from("scores").select("score, joueur, profils(pseudo, avatar)").eq("jeu", "jmwdr0y57").order("score", { ascending: false }).limit(10);
        return error ? err(error) : { moi: session.user.id, joueurs: data.map((x) => ({ id: x.joueur, points: Number(x.score), pseudo: x.profils?.pseudo || "Joueur", avatar: imageSure(x.profils?.avatar) || "" })) };
      }
      if (action === "collection") {
        const id = a.joueur || session.user.id;
        const { data, error } = await sb.from("tcg_cartes").select("carte, nombre").eq("joueur", id).gt("nombre", 0).limit(2000);
        return error ? err(error) : { cartes: Object.fromEntries(data.map((x) => [x.carte, x.nombre])) };
      }
    } catch (e) { return err(e); }
    return null;
  };

  // Modération : retirer un score truqué (seulement le compte qui a l'e-mail de l'onglet Contact)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-retirer-score]"); if (!b || !estModerateur()) return;
    if (!confirm("Retirer ce score du classement ?")) return;
    const { error, count } = await sb.from("scores").delete({ count: "exact" }).eq("joueur", b.dataset.retirerScore).eq("jeu", b.dataset.jeu);
    notifier(error || !count ? "Impossible : relance le code SQL (admin → Comptes) et connecte-toi avec l'e-mail de l'onglet Contact." : "Score retiré du classement.");
    P.afficherClassement(b.dataset.jeu);
  });

  // Si la page est fermée pendant une partie, on tente un dernier envoi
  addEventListener("pagehide", () => { if (partie) envoyerSauvegarde(false); });
  // À la déconnexion, la progression des jeux est retirée de l'appareil (elle reste sur le compte)
  const deconnexionOriginale = () => { const r = lireLS(REGISTRE, {}); Object.values(r).flat().forEach((k) => { try { localStorage.removeItem(k); } catch {} }); };
  document.addEventListener("click", (e) => { if (e.target.closest("[data-deconnexion]")) deconnexionOriginale(); }, true);
})();

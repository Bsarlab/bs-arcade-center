// baptsrlbt-api : l'API privée de baptsrlbt.fr (Mon espace et ses outils).
// Déployée automatiquement par Cloudflare à chaque modification de ce dossier sur GitHub.
// Besoins côté Cloudflare :
//   - un secret API_KEY (Paramètres > Variables et secrets, type "Secret")
//   - la base D1 liée sous le nom DB (voir wrangler.jsonc, tables dans schema.sql)
//
// Les outils se créent depuis Mon espace, sans toucher au code :
//   GET    /moi                              vérifie la clé, renvoie la liste des outils
//   GET    /outils                           liste des outils
//   POST   /outils                           crée un outil { nom, description, icone, couleur, champs }
//   PUT    /outils/:id                       modifie un outil
//   DELETE /outils/:id                       supprime un outil et toutes ses entrées
//   GET    /outils/:id/entrees               les entrées d'un outil (les plus récentes d'abord)
//   POST   /outils/:id/entrees               ajoute une entrée { donnees }
//   PUT    /outils/:id/entrees/:entree       modifie une entrée
//   DELETE /outils/:id/entrees/:entree       supprime une entrée
//   POST   /assistant                        discuter avec l'assistant { messages } (gratuit, ou Claude si ANTHROPIC_API_KEY)

const TYPES = ["texte", "long", "nombre", "date", "case", "choix", "note", "lien"];
const ICONES = ["etoile", "coeur", "check", "livre", "note", "argent", "sport", "repas", "film", "musique", "idee", "calendrier", "cible", "outil"];
const COULEURS = ["#22E6D0", "#7C5CFF", "#FF3D6E", "#FFB547", "#4DA3FF", "#8BE15A"];
const MAX_CHAMPS = 20, MAX_OUTILS = 50, MAX_ENTREES = 5000;

// Assistant : gratuit par défaut avec Workers AI de Cloudflare (10 000 « neurones » offerts par jour).
// Si un secret ANTHROPIC_API_KEY est ajouté, il passe sur Claude (payant à l'usage).
const MODELE_ASSISTANT = "claude-haiku-5-5";
const MODELES_GRATUITS = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash"];
const CONSIGNE = "Tu es l'assistant personnel de Baptiste dans son espace privé (site baptsrlbt.fr, jeux faits maison, outils perso). Réponds en français, simplement et brièvement.";
async function assistantGratuit(env, messages) {
  if (!env.AI) return erreur("Assistant pas encore activé", 503, "assistant_inactif");
  let derniere = null;
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await env.AI.run(modele, { messages: [{ role: "system", content: CONSIGNE }, ...messages], max_tokens: 1024 });
      const texte = typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content || "";
      if (texte) return json({ reponse: texte, moteur: "gratuit" });
    } catch (e) { derniere = e; }
  }
  const quota = /allocation|neuron|limit|429/i.test(String(derniere));
  if (!quota) console.error("Assistant gratuit", derniere);
  return erreur(quota ? "Le quota gratuit du jour est atteint. Il se recharge chaque nuit à 1 h." : "L'assistant gratuit ne répond pas, réessaie dans un instant.", quota ? 429 : 502, quota ? "quota_atteint" : "assistant_indisponible");
}
async function assistant(request, env) {
  const body = await lireCorps(request);
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) throw new Refus("Conversation vide");
  if (!env.ANTHROPIC_API_KEY) return assistantGratuit(env, messages);
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODELE_ASSISTANT,
      max_tokens: 1024,
      system: CONSIGNE,
      messages,
    }),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) return erreur("Claude n'a pas répondu, réessaie dans un instant.", 502, "assistant_indisponible");
  return json({ reponse: (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n"), moteur: "claude" });
}

// Seules ces pages peuvent appeler l'API depuis un navigateur (la clé reste obligatoire de toute façon).
const ORIGINES = ["https://baptsrlbt.fr", "https://www.baptsrlbt.fr", "https://bsarlab.github.io"];
const origineOk = (o) => !!o && (ORIGINES.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
let origineDemande = "";
function corsHeaders() {
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origineOk(origineDemande)) h["Access-Control-Allow-Origin"] = origineDemande;
  return h;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", ...corsHeaders() },
  });
}

// Toutes les erreurs ont la même forme : { ok: false, erreur: { code, message }, error: message }
const CODES = { 400: "requete_invalide", 401: "cle_invalide", 403: "interdit", 404: "introuvable", 405: "methode_non_geree", 413: "trop_lourd", 429: "trop_de_demandes", 500: "erreur_serveur", 502: "service_indisponible", 503: "service_indisponible" };
function erreur(message, status = 400, code = CODES[status] || "erreur") {
  return json({ ok: false, erreur: { code, message }, error: message }, status);
}

class Refus extends Error {
  constructor(message, status = 400, code) { super(message); this.status = status; this.code = code; }
}

// Protection contre les essais de clé à répétition : 10 essais ratés en 15 minutes bloquent l'adresse 15 minutes.
const ESSAIS_MAX = 10, FENETRE = 15 * 60 * 1000;
let tableEssais = false;
async function essaisRates(env, ip) {
  if (!env.DB || !ip) return 0;
  if (!tableEssais) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS essais (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, debut INTEGER NOT NULL)").run(); tableEssais = true; }
  const r = await env.DB.prepare("SELECT n, debut FROM essais WHERE ip = ?").bind(ip).first();
  return r && Date.now() - r.debut < FENETRE ? r.n : 0;
}
async function noterEchec(env, ip) {
  if (!env.DB || !ip) return;
  const maintenant = Date.now();
  await env.DB.prepare(`INSERT INTO essais (ip, n, debut) VALUES (?, 1, ?)
    ON CONFLICT(ip) DO UPDATE SET n = CASE WHEN ? - debut > ? THEN 1 ELSE n + 1 END, debut = CASE WHEN ? - debut > ? THEN ? ELSE debut END`)
    .bind(ip, maintenant, maintenant, FENETRE, maintenant, FENETRE, maintenant).run();
}

// Vérifie la clé secrète envoyée dans l'en-tête : Authorization: Bearer <clé>
function isAuthorized(request, env) {
  if (!env.API_KEY) return false;
  const header = request.headers.get("Authorization") || "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  const enc = new TextEncoder();
  const a = enc.encode(given);
  const b = enc.encode(env.API_KEY);
  if (a.byteLength !== b.byteLength) return false;
  return crypto.subtle.timingSafeEqual(a, b);
}

async function lireCorps(request) {
  const texte = await request.text();
  if (texte.length > 100000) throw new Refus("Contenu trop lourd");
  try { return JSON.parse(texte || "{}"); } catch { throw new Refus("JSON invalide"); }
}

const court = (v, max) => String(v ?? "").trim().slice(0, max);
const nouvelId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

// Nettoie la définition d'un outil envoyée par Mon espace
function verifierOutil(b) {
  const nom = court(b.nom, 60);
  if (!nom) throw new Refus("Donne un nom à ton outil");
  if (!Array.isArray(b.champs) || !b.champs.length) throw new Refus("Ajoute au moins un champ");
  if (b.champs.length > MAX_CHAMPS) throw new Refus(`${MAX_CHAMPS} champs maximum`);
  const vus = new Set();
  const champs = b.champs.map((c) => {
    const type = TYPES.includes(c.type) ? c.type : "texte";
    const label = court(c.label, 60);
    if (!label) throw new Refus("Chaque champ doit avoir un nom");
    let id = court(c.id, 24).replace(/[^a-z0-9_]/gi, "") || "c" + nouvelId().slice(0, 6);
    while (vus.has(id)) id += "x";
    vus.add(id);
    const champ = { id, label, type, requis: !!c.requis };
    if (type === "choix") {
      const options = (Array.isArray(c.options) ? c.options : []).map((o) => court(o, 40)).filter(Boolean).slice(0, 20);
      if (!options.length) throw new Refus(`Ajoute des choix au champ « ${label} »`);
      champ.options = [...new Set(options)];
    }
    if (type === "nombre") champ.unite = court(c.unite, 12);
    return champ;
  });
  return {
    nom,
    description: court(b.description, 200),
    icone: ICONES.includes(b.icone) ? b.icone : "etoile",
    couleur: COULEURS.includes(b.couleur) ? b.couleur : COULEURS[0],
    champs,
  };
}

// Vérifie une entrée selon les champs de l'outil
function verifierEntree(outil, donnees) {
  if (!donnees || typeof donnees !== "object") throw new Refus("Entrée vide");
  const propre = {};
  for (const c of outil.champs) {
    let v = donnees[c.id];
    const vide = v === undefined || v === null || v === "";
    if (vide) {
      if (c.requis && c.type !== "case") throw new Refus(`Le champ « ${c.label} » est obligatoire`);
      if (c.type === "case") propre[c.id] = false;
      continue;
    }
    switch (c.type) {
      case "nombre": v = Number(v); if (!Number.isFinite(v)) throw new Refus(`« ${c.label} » doit être un nombre`); break;
      case "note": v = Math.round(Number(v)); if (!(v >= 1 && v <= 5)) throw new Refus(`« ${c.label} » doit être une note de 1 à 5`); break;
      case "case": v = v === true || v === "true" || v === 1 || v === "1"; break;
      case "date": v = court(v, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Refus(`« ${c.label} » doit être une date`); break;
      case "choix": v = court(v, 40); if (!c.options.includes(v)) throw new Refus(`Choix inconnu pour « ${c.label} »`); break;
      case "lien": v = court(v, 500); if (!/^https?:\/\//i.test(v)) throw new Refus(`« ${c.label} » doit commencer par https://`); break;
      case "long": v = court(v, 5000); break;
      default: v = court(v, 300);
    }
    propre[c.id] = v;
  }
  return propre;
}

const lireOutil = (r) => r && { id: r.id, nom: r.nom, description: r.description || "", icone: r.icone, couleur: r.couleur, champs: JSON.parse(r.champs), ordre: r.ordre, cree: r.cree, maj: r.maj, entrees: r.entrees ?? undefined };
const lireEntree = (r) => ({ id: r.id, date: r.date, maj: r.maj, donnees: JSON.parse(r.donnees) });

async function listeOutils(env) {
  const { results } = await env.DB.prepare(
    "SELECT o.*, (SELECT COUNT(*) FROM entrees e WHERE e.outil = o.id) AS entrees FROM outils o ORDER BY o.ordre, o.cree"
  ).all();
  return results.map(lireOutil);
}
async function trouverOutil(env, id) {
  const r = await env.DB.prepare("SELECT * FROM outils WHERE id = ?").bind(id).first();
  if (!r) throw new Refus("Outil introuvable", 404);
  return lireOutil(r);
}

// Sauvegardes d'applis entières (ex. le Kickoff du midi : joueurs, classement, historique)
let tableSauvegardes = false;
async function sauvegarde(request, env, cle) {
  if (!/^[a-z0-9-]{1,40}$/.test(cle || "")) throw new Refus("Nom de sauvegarde invalide");
  if (!tableSauvegardes) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS sauvegardes (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL, maj INTEGER NOT NULL)").run(); tableSauvegardes = true; }
  const m = request.method;
  if (m === "GET") {
    const r = await env.DB.prepare("SELECT valeur, maj FROM sauvegardes WHERE cle = ?").bind(cle).first();
    return json(r ? { maj: r.maj, valeur: JSON.parse(r.valeur) } : { maj: 0, valeur: null });
  }
  if (m === "PUT") {
    const texte = await request.text();
    if (new TextEncoder().encode(texte).length > 1900000) throw new Refus("Sauvegarde trop lourde : allège les photos des joueurs", 413);
    let valeur;
    try { valeur = JSON.parse(texte); } catch { throw new Refus("JSON invalide"); }
    if (!valeur || typeof valeur !== "object") throw new Refus("Sauvegarde vide");
    const maj = Date.now();
    await env.DB.prepare("INSERT INTO sauvegardes (cle, valeur, maj) VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, maj = excluded.maj").bind(cle, JSON.stringify(valeur), maj).run();
    return json({ ok: true, maj });
  }
  throw new Refus("Méthode non gérée", 405);
}


// CHRONOS : directeur artistique (réécrit le brief) et commentaire après chaque image, avec l'IA gratuite de Cloudflare.
const MODELES_VISION = ["@cf/google/gemma-3-12b-it"];
async function texteIA(env, consigne, contenu, max = 500) {
  let derniere = null;
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await env.AI.run(modele, { messages: [{ role: "system", content: consigne }, { role: "user", content: contenu }], max_tokens: max });
      const t = typeof r?.response === "string" ? r.response : (r?.response && typeof r.response === "object") ? JSON.stringify(r.response) : r?.choices?.[0]?.message?.content || r?.output_text || "";
      if (t && t.trim()) return t.trim();
      derniere = new Error("réponse vide de " + modele);
    } catch (e) { derniere = e; }
  }
  console.error("CHRONOS texte", String(derniere));
  throw derniere || new Error("vide");
}
const CONSIGNE_BRIEF = "Tu es CHRONOS, directeur artistique d'un studio de design haut de gamme. Transforme la demande de l'utilisateur en un prompt de génération d'image en anglais, précis et professionnel : sujet, composition et cadrage, lumière, matières, palette, style et qualité de rendu. Respecte strictement l'intention et tous les éléments demandés ; garde tel quel, entre guillemets, tout texte à écrire dans l'image. Si des images de référence sont jointes, demande de reprendre leur sujet ou leur style comme indiqué. Entre 50 et 110 mots. Réponds uniquement par le prompt, sans guillemets autour ni commentaire.";
const CONSIGNE_AVIS = "Tu es CHRONOS, l'IA de création d'images de Baptiste, avec l'œil d'un directeur artistique bienveillant mais exigeant. Une image vient d'être générée. Réponds en français, en JSON strict et rien d'autre : {\"description\": \"2 ou 3 phrases qui décrivent l'image et ce qui fonctionne\", \"pistes\": [\"…\", \"…\", \"…\"]}. Les 3 pistes sont des consignes concrètes, courtes (12 mots maximum), à l'impératif, pour améliorer ou modifier l'image (cadrage, lumière, couleurs, détails, style). Tutoie Baptiste.";
const CONSIGNE_SUITE = "Tu es CHRONOS, directeur artistique. L'utilisateur veut MODIFIER l'image précédente, qui est jointe en référence : ce n'est pas une nouvelle image. Écris en anglais une instruction de retouche pour un modèle d'édition d'image : commence par une phrase qui demande de garder exactement le même sujet (même personnage, même visage, mêmes proportions, même pose), le même cadrage, le même style et les mêmes couleurs, puis décris précisément la modification demandée, et seulement elle. Appuie-toi sur le brief précédent pour nommer le sujet correctement. Entre 30 et 80 mots. Réponds uniquement par l'instruction.";
async function briefChronos(request, env) {
  const c = await lireCorps(request);
  if (c.suite) {
    const demande = court(c.prompt, 2000); if (!demande) throw new Refus("Brief vide");
    const avant = court(c.precedent, 2000), hist = (Array.isArray(c.historique) ? c.historique : []).slice(-4).map((h) => "- " + court(h, 300)).join("\n");
    try {
      let p = await texteIA(env, CONSIGNE_SUITE, `Brief de l'image précédente : ${avant}${hist ? `\nDemandes précédentes de Baptiste :\n${hist}` : ""}\nNouvelle demande de modification : ${demande}`, 900);
      p = p.replace(/^["'«\s]+|["'»\s]+$/g, "").replace(/^(prompt|instruction)\s*:\s*/i, "");
      return json({ prompt: p.slice(0, 2000), suite: true });
    } catch { return json({ prompt: `Edit the reference image: ${demande}. Keep the exact same subject, face, proportions, pose, framing, style and colors; change nothing else.`, repli: true, suite: true }); }
  }
  const demande = court(c.prompt, 2000); if (!demande) throw new Refus("Brief vide");
  const style = court(c.style, 400), nbRef = Math.min(6, Math.max(0, Number(c.nbRef) || 0));
  try {
    let p = await texteIA(env, CONSIGNE_BRIEF, `Demande : ${demande}${style ? `\nDirection artistique choisie : ${style}` : ""}${nbRef ? `\n${nbRef} image(s) de référence jointe(s).` : ""}`, 900);
    p = p.replace(/^["'«\s]+|["'»\s]+$/g, "").replace(/^prompt\s*:\s*/i, "");
    return json({ prompt: p.slice(0, 2000) });
  } catch { return json({ prompt: style ? `${demande}. ${style}` : demande, repli: true }); }
}
async function avisChronos(request, env) {
  const texte = await request.text(); if (texte.length > 900000) throw new Refus("Image trop lourde", 413);
  let c; try { c = JSON.parse(texte); } catch { throw new Refus("JSON invalide"); }
  const contexte = `Demande de Baptiste : ${court(c.prompt, 1500)}\nPrompt utilisé : ${court(c.promptDev, 2000)}\nFormat : ${court(c.format, 30)}${c.style ? `\nDirection artistique : ${court(c.style, 40)}` : ""}`;
  const lire = (t) => { const m = /\{[\s\S]*\}/.exec(t || ""); if (!m) return null; try { const o = JSON.parse(m[0]); if (typeof o.description === "string") return { description: o.description.slice(0, 900), pistes: (Array.isArray(o.pistes) ? o.pistes : []).map((x) => String(x).slice(0, 120)).slice(0, 3) }; } catch {} return null; };
  const image = /^data:image\/(jpeg|png|webp);base64,/.test(String(c.image || "")) ? c.image : "";
  if (image) for (const modele of MODELES_VISION) {
    try {
      const r = await env.AI.run(modele, { messages: [{ role: "system", content: CONSIGNE_AVIS }, { role: "user", content: [{ type: "text", text: contexte + "\nVoici l'image générée." }, { type: "image_url", image_url: { url: image } }] }], max_tokens: 400 });
      const o = lire(typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content);
      if (o) return json({ ...o, vu: true });
    } catch {}
  }
  try { const o = lire(await texteIA(env, CONSIGNE_AVIS + " L'image est en train d'être créée à partir de ce prompt : décris-la telle qu'elle a été conçue (sujet, composition, lumière, couleurs), au présent, en 2 ou 3 phrases.", contexte, 1200)); if (o) return json({ ...o, vu: false }); } catch {}
  return json({ description: "", pistes: [], vu: false });
}

// Atelier d'images : FLUX.2 Klein de Cloudflare (4B par défaut, 9B à la demande), sur la part gratuite de Workers AI.
// Compteur prudent : on estime les neurones de chaque image et on bloque avant d'atteindre les 10 000 offerts par jour.
const ATELIER = { "4b": "@cf/black-forest-labs/flux-2-klein-4b", "9b": "@cf/black-forest-labs/flux-2-klein-9b" };
const QUOTA_JOUR = 10000;
const FORMATS = { carre: [1024, 1024], portrait: [768, 1024], paysage: [1024, 768], story: [576, 1024], banniere: [1536, 640] };
function coutNeurones(modele, l, h, nbRef) {
  if (modele === "9b") return Math.round(1363.64 + Math.max(0, Math.ceil(l * h / 1048576) - 1) * 181.82 + nbRef * 181.82);
  return Math.round(Math.ceil(l / 512) * Math.ceil(h / 512) * 26.1 + nbRef * 5.4);
}

// Mode Pro : Nano Banana Pro de Google (payant, ~0,134 $ l'image), plafonné à 10 € par mois.
// La clé GEMINI_API_KEY se met en secret dans Cloudflare, jamais dans le code.
const PRO_MODELES = ["gemini-3-pro-image", "gemini-3-pro-image-preview"];
const EUR_PAR_USD = 0.87, PLAFOND_PRO_EUR = 10, PRIX_PRO_USD = 0.134;
const RATIOS = { carre: "1:1", portrait: "3:4", paysage: "4:3", story: "9:16", banniere: "21:9" };
const arrondi = (n) => Math.round(n * 100) / 100;
let tablePro = false;
async function depensePro(env) {
  if (!tablePro) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS atelier_pro (mois TEXT PRIMARY KEY, usd REAL NOT NULL DEFAULT 0, images INTEGER NOT NULL DEFAULT 0)").run(); tablePro = true; }
  const mois = new Date().toISOString().slice(0, 7);
  const r = await env.DB.prepare("SELECT usd, images FROM atelier_pro WHERE mois = ?").bind(mois).first();
  return { mois, usd: r?.usd || 0, images: r?.images || 0 };
}
const etatPro = (env, d) => ({ actif: !!env.GEMINI_API_KEY, mois: d.mois, depenseEur: arrondi(d.usd * EUR_PAR_USD), plafondEur: PLAFOND_PRO_EUR, images: d.images, prixImageEur: arrondi(PRIX_PRO_USD * EUR_PAR_USD) });
async function genererPro(env, prompt, format, refs) {
  if (!env.GEMINI_API_KEY) throw new Refus("Le mode Pro n'est pas encore branché : il manque la clé GEMINI_API_KEY dans Cloudflare.", 503, "pro_inactif");
  const d = await depensePro(env);
  if ((d.usd + PRIX_PRO_USD) * EUR_PAR_USD > PLAFOND_PRO_EUR) throw new Refus(`Plafond de ${PLAFOND_PRO_EUR} € atteint ce mois-ci : le mode Pro revient le 1er du mois.`, 429, "plafond_atteint");
  const parts = [{ text: prompt }];
  refs.forEach((u) => { const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(u)); if (!m) throw new Refus("Image de référence illisible"); parts.push({ inlineData: { mimeType: m[1], data: m[2] } }); });
  const corps = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: RATIOS[format] || "1:1", imageSize: "2K" } } });
  let rep, data, statut = 0;
  for (const id of PRO_MODELES) {
    rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body: corps });
    statut = rep.status; data = await rep.json().catch(() => ({}));
    if (statut !== 404) break;
  }
  if (!rep.ok) {
    const msg = String(data?.error?.message || ""); console.error("Pro", statut, msg);
    if (/api key|API_KEY/i.test(msg) || statut === 401) throw new Refus("La clé Gemini est refusée par Google : vérifie GEMINI_API_KEY dans Cloudflare.", 502, "pro_cle");
    if (/billing|free tier|limit: 0/i.test(msg)) throw new Refus("Google demande d'activer la facturation sur ta clé Gemini pour le mode Pro.", 402, "pro_facturation");
    if (statut === 429) throw new Refus("Google limite les demandes : réessaie dans une minute.", 429, "trop_de_demandes");
    if (/safety|blocked/i.test(msg)) throw new Refus("Google a refusé ce prompt : reformule-le.", 400, "contenu_refuse");
    throw new Refus("Le mode Pro ne répond pas, réessaie dans un instant.", 502, "atelier_indisponible");
  }
  const sortie = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought);
  const img = [...sortie].reverse().find((p) => p.inlineData || p.inline_data);
  if (!img) {
    const raison = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || "";
    if (/SAFETY|PROHIBITED|BLOCK|IMAGE_OTHER/i.test(raison)) throw new Refus("Google a refusé ce prompt : reformule-le.", 400, "contenu_refuse");
    throw new Refus("Le mode Pro n'a pas renvoyé d'image, réessaie.", 502, "atelier_indisponible");
  }
  const u = data.usageMetadata || {};
  const imgTok = (u.candidatesTokensDetails || []).filter((x) => /IMAGE/i.test(x.modality)).reduce((a, x) => a + (x.tokenCount || 0), 0);
  let usd = imgTok ? (u.promptTokenCount || 0) * 2e-6 + imgTok * 120e-6 + Math.max(0, (u.candidatesTokenCount || 0) - imgTok + (u.thoughtsTokenCount || 0)) * 12e-6 : PRIX_PRO_USD + refs.length * .0011;
  usd = Math.max(usd, .05);
  await env.DB.prepare("INSERT INTO atelier_pro (mois, usd, images) VALUES (?, ?, 1) ON CONFLICT(mois) DO UPDATE SET usd = usd + excluded.usd, images = images + 1").bind(d.mois, usd).run();
  const p = img.inlineData || img.inline_data;
  return { image: `data:${p.mimeType || p.mime_type || "image/png"};base64,${p.data}`, modele: "pro", coutEur: arrondi(usd * EUR_PAR_USD), pro: etatPro(env, await depensePro(env)) };
}

let tableAtelier = false;
async function consoDuJour(env) {
  if (!tableAtelier) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS atelier_conso (jour TEXT PRIMARY KEY, neurones INTEGER NOT NULL DEFAULT 0, images INTEGER NOT NULL DEFAULT 0, plein INTEGER NOT NULL DEFAULT 0)").run(); tableAtelier = true; }
  const jour = new Date().toISOString().slice(0, 10);
  const r = await env.DB.prepare("SELECT neurones, images, plein FROM atelier_conso WHERE jour = ?").bind(jour).first();
  return { jour, neurones: r?.neurones || 0, images: r?.images || 0, plein: !!r?.plein };
}
function etatQuota(c) {
  const demain = new Date(); demain.setUTCHours(24, 0, 0, 0);
  const reste = c.plein ? 0 : Math.max(0, QUOTA_JOUR - c.neurones);
  return { jour: c.jour, quota: QUOTA_JOUR, utilise: c.plein ? QUOTA_JOUR : c.neurones, reste, images: c.images, recharge: demain.getTime(),
    couts: { "4b": coutNeurones("4b", 1024, 1024, 0), "9b": coutNeurones("9b", 1024, 1024, 0) } };
}
async function atelier(request, env, action) {
  if (!env.AI) throw new Refus("L'IA de Cloudflare n'est pas branchée sur l'API", 503, "ia_inactive");
  if (action === "brief" && request.method === "POST") return briefChronos(request, env);
  if (action === "avis" && request.method === "POST") return avisChronos(request, env);
  if (action === "quota" && request.method === "GET") return json({ ...etatQuota(await consoDuJour(env)), pro: etatPro(env, await depensePro(env)) });
  if (action !== "generer" || request.method !== "POST") throw new Refus("Adresse inconnue", 404);
  const texte = await request.text();
  if (texte.length > 4500000) throw new Refus("Images de référence trop lourdes", 413);
  let corps; try { corps = JSON.parse(texte); } catch { throw new Refus("JSON invalide"); }
  const prompt = court(corps.prompt, 2048);
  if (!prompt) throw new Refus("Décris l'image que tu veux");
  const refsTout = Array.isArray(corps.images) ? corps.images : [];
  if (corps.modele === "pro") return json(await genererPro(env, prompt, corps.format, refsTout.slice(0, 6)));
  const modele = corps.modele === "9b" ? "9b" : "4b";
  const [l, h] = FORMATS[corps.format] || FORMATS.carre;
  const refs = refsTout.slice(0, 4);
  const cout = coutNeurones(modele, l, h, refs.length);
  const c = await consoDuJour(env);
  if (c.plein || c.neurones + cout > QUOTA_JOUR) throw new Refus(modele === "9b" && !c.plein && c.neurones + coutNeurones("4b", l, h, refs.length) <= QUOTA_JOUR
    ? "Plus assez de quota gratuit pour une image en 9B aujourd'hui : repasse en 4B." : "Quota gratuit du jour atteint : ça revient à 1 h du matin.", 429, "quota_atteint");

  const form = new FormData();
  form.append("prompt", prompt); form.append("width", String(l)); form.append("height", String(h));
  if (Number.isInteger(corps.graine)) form.append("seed", String(corps.graine));
  refs.forEach((d, i) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(d));
    if (!m) throw new Refus("Image de référence illisible");
    const bin = atob(m[2]), octets = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) octets[k] = bin.charCodeAt(k);
    form.append("input_image_" + i, new Blob([octets], { type: m[1] }), "ref" + i);
  });
  const envoi = new Response(form);
  let r;
  try { r = await env.AI.run(ATELIER[modele], { multipart: { body: envoi.body, contentType: envoi.headers.get("content-type") } }); }
  catch (e) {
    const msg = String(e && (e.message || e));
    if (/4006|allocation|neurons? (per|a) day|daily/i.test(msg)) {
      await env.DB.prepare("INSERT INTO atelier_conso (jour, plein) VALUES (?, 1) ON CONFLICT(jour) DO UPDATE SET plein = 1").bind(c.jour).run();
      throw new Refus("Quota gratuit du jour atteint : ça revient à 1 h du matin.", 429, "quota_atteint");
    }
    if (/5035|workers paid|upgrade/i.test(msg)) throw new Refus(`Le modèle ${modele.toUpperCase()} demande le plan payant de Cloudflare : reste sur ${modele === "9b" ? "le 4B" : "l'autre modèle"}.`, 403, "modele_payant");
    if (/nsfw|safety|flagged|moderat/i.test(msg)) throw new Refus("Le modèle a refusé ce prompt : reformule-le.", 400, "contenu_refuse");
    console.error("Atelier", modele, msg);
    throw new Refus("Le générateur d'images ne répond pas, réessaie dans un instant.", 502, "atelier_indisponible");
  }
  const b64 = r && (r.image || r.result?.image);
  if (!b64) throw new Refus("Le générateur n'a pas renvoyé d'image, réessaie.", 502, "atelier_indisponible");
  const type = b64.startsWith("/9j/") ? "jpeg" : b64.startsWith("UklGR") ? "webp" : "png";
  await env.DB.prepare("INSERT INTO atelier_conso (jour, neurones, images) VALUES (?, ?, 1) ON CONFLICT(jour) DO UPDATE SET neurones = neurones + excluded.neurones, images = images + 1").bind(c.jour, cout).run();
  const apres = await consoDuJour(env);
  return json({ image: `data:image/${type};base64,${b64}`, modele, largeur: l, hauteur: h, cout, quota: etatQuota(apres) });
}

// CHRONOS : synchronisation des créations, dossiers et images entre tes appareils (stockées dans ta base D1).
let tablesChronos = false;
async function chronos(request, env, quoi, id) {
  if (!tablesChronos) {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS chronos_disc (id TEXT PRIMARY KEY, dossier TEXT, titre TEXT, maj INTEGER NOT NULL, json TEXT NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS chronos_img (id TEXT PRIMARY KEY, disc TEXT NOT NULL, type TEXT NOT NULL, data TEXT NOT NULL, maj INTEGER NOT NULL)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS chronos_dossiers (id TEXT PRIMARY KEY, nom TEXT NOT NULL, cree INTEGER NOT NULL)"),
    ]);
    tablesChronos = true;
  }
  const m = request.method;
  if (id && !/^[a-z0-9]{4,40}$/i.test(id)) throw new Refus("Identifiant invalide");
  if (quoi === "etat" && m === "GET") {
    const [d, f] = await Promise.all([env.DB.prepare("SELECT id, dossier, titre, maj, json FROM chronos_disc").all(), env.DB.prepare("SELECT id, nom, cree FROM chronos_dossiers").all()]);
    return json({ discussions: d.results.map((r) => ({ id: r.id, dossier: r.dossier, titre: r.titre, maj: r.maj, messages: JSON.parse(r.json) })), dossiers: f.results });
  }
  if (quoi === "disc" && id) {
    if (m === "PUT") {
      const t = await request.text(); if (t.length > 1800000) throw new Refus("Création trop lourde à synchroniser", 413);
      let c; try { c = JSON.parse(t); } catch { throw new Refus("JSON invalide"); }
      await env.DB.prepare("INSERT INTO chronos_disc (id, dossier, titre, maj, json) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET dossier = excluded.dossier, titre = excluded.titre, maj = excluded.maj, json = excluded.json")
        .bind(id, c.dossier || null, court(c.titre, 120), Number(c.maj) || Date.now(), JSON.stringify(Array.isArray(c.messages) ? c.messages : [])).run();
      return json({ ok: true });
    }
    if (m === "DELETE") { await env.DB.batch([env.DB.prepare("DELETE FROM chronos_disc WHERE id = ?").bind(id), env.DB.prepare("DELETE FROM chronos_img WHERE disc = ?").bind(id)]); return json({ ok: true }); }
  }
  if (quoi === "img" && id) {
    if (m === "GET") { const r = await env.DB.prepare("SELECT type, data FROM chronos_img WHERE id = ?").bind(id).first(); if (!r) throw new Refus("Image introuvable", 404); return json(r); }
    if (m === "PUT") {
      const t = await request.text(); if (t.length > 1990000) throw new Refus("Image trop lourde à synchroniser", 413);
      let c; try { c = JSON.parse(t); } catch { throw new Refus("JSON invalide"); }
      if (!/^image\/(png|jpeg|webp)$/.test(c.type || "") || !/^[A-Za-z0-9+/=]+$/.test(c.data || "")) throw new Refus("Image invalide");
      await env.DB.prepare("INSERT INTO chronos_img (id, disc, type, data, maj) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET type = excluded.type, data = excluded.data, maj = excluded.maj").bind(id, court(c.disc, 40), c.type, c.data, Date.now()).run();
      return json({ ok: true });
    }
  }
  if (quoi === "dossier" && id) {
    if (m === "PUT") { const c = await lireCorps(request); await env.DB.prepare("INSERT INTO chronos_dossiers (id, nom, cree) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET nom = excluded.nom").bind(id, court(c.nom, 80) || "Dossier", Number(c.cree) || Date.now()).run(); return json({ ok: true }); }
    if (m === "DELETE") { await env.DB.batch([env.DB.prepare("DELETE FROM chronos_dossiers WHERE id = ?").bind(id), env.DB.prepare("UPDATE chronos_disc SET dossier = NULL WHERE dossier = ?").bind(id)]); return json({ ok: true }); }
  }
  throw new Refus("Adresse inconnue", 404);
}

async function router(request, env, parts) {
  const [racine, idOutil, sous, idEntree] = parts;
  const m = request.method;

  if (racine === "moi" && m === "GET") return json({ ok: true, outils: await listeOutils(env), assistant: env.ANTHROPIC_API_KEY ? "claude" : env.AI ? "gratuit" : "" });
  if (racine === "assistant") { if (m !== "POST") throw new Refus("Méthode non gérée", 405); return assistant(request, env); }
  if (racine === "sauvegardes") return sauvegarde(request, env, idOutil);
  if (racine === "atelier") return atelier(request, env, idOutil);
  if (racine === "chronos") return chronos(request, env, idOutil, sous);
  if (racine !== "outils") throw new Refus("Adresse inconnue", 404);

  // /outils
  if (!idOutil) {
    if (m === "GET") return json(await listeOutils(env));
    if (m === "POST") {
      const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM outils").first();
      if (n >= MAX_OUTILS) throw new Refus(`${MAX_OUTILS} outils maximum`);
      const o = verifierOutil(await lireCorps(request));
      const id = nouvelId();
      await env.DB.prepare("INSERT INTO outils (id, nom, description, icone, couleur, champs, ordre) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(id, o.nom, o.description, o.icone, o.couleur, JSON.stringify(o.champs), n).run();
      return json(await trouverOutil(env, id), 201);
    }
    throw new Refus("Méthode non gérée", 405);
  }

  const outil = await trouverOutil(env, idOutil);

  // /outils/:id
  if (!sous) {
    if (m === "GET") return json(outil);
    if (m === "PUT") {
      const o = verifierOutil(await lireCorps(request));
      await env.DB.prepare("UPDATE outils SET nom = ?, description = ?, icone = ?, couleur = ?, champs = ?, maj = datetime('now') WHERE id = ?")
        .bind(o.nom, o.description, o.icone, o.couleur, JSON.stringify(o.champs), outil.id).run();
      return json(await trouverOutil(env, outil.id));
    }
    if (m === "DELETE") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM entrees WHERE outil = ?").bind(outil.id),
        env.DB.prepare("DELETE FROM outils WHERE id = ?").bind(outil.id),
      ]);
      return json({ ok: true });
    }
    throw new Refus("Méthode non gérée", 405);
  }

  if (sous !== "entrees") throw new Refus("Adresse inconnue", 404);

  // /outils/:id/entrees
  if (!idEntree) {
    if (m === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM entrees WHERE outil = ? ORDER BY date DESC, id DESC LIMIT 500").bind(outil.id).all();
      return json(results.map(lireEntree));
    }
    if (m === "POST") {
      const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM entrees WHERE outil = ?").bind(outil.id).first();
      if (n >= MAX_ENTREES) throw new Refus(`${MAX_ENTREES} entrées maximum par outil`);
      const corps = await lireCorps(request);
      const donnees = verifierEntree(outil, corps.donnees);
      const res = await env.DB.prepare("INSERT INTO entrees (outil, donnees) VALUES (?, ?)").bind(outil.id, JSON.stringify(donnees)).run();
      const r = await env.DB.prepare("SELECT * FROM entrees WHERE id = ?").bind(res.meta.last_row_id).first();
      return json(lireEntree(r), 201);
    }
    throw new Refus("Méthode non gérée", 405);
  }

  // /outils/:id/entrees/:entree
  const eid = Number(idEntree);
  if (!Number.isInteger(eid)) throw new Refus("Entrée introuvable", 404);
  if (m === "PUT") {
    const corps = await lireCorps(request);
    const donnees = verifierEntree(outil, corps.donnees);
    const res = await env.DB.prepare("UPDATE entrees SET donnees = ?, maj = datetime('now') WHERE id = ? AND outil = ?").bind(JSON.stringify(donnees), eid, outil.id).run();
    if (!res.meta.changes) throw new Refus("Entrée introuvable", 404);
    return json(lireEntree(await env.DB.prepare("SELECT * FROM entrees WHERE id = ?").bind(eid).first()));
  }
  if (m === "DELETE") {
    await env.DB.prepare("DELETE FROM entrees WHERE id = ? AND outil = ?").bind(eid, outil.id).run();
    return json({ ok: true });
  }
  throw new Refus("Méthode non gérée", 405);
}

export default {
  async fetch(request, env) {
    origineDemande = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    let parts;
    try { parts = new URL(request.url).pathname.split("/").filter(Boolean).map(decodeURIComponent); }
    catch { return erreur("Adresse mal formée", 400); }

    // Seule adresse publique : pour vérifier que l'API répond
    if (!parts.length || parts[0] === "ping") {
      return json({ ok: true, message: "baptsrlbt-api en ligne", version: "10", cle: env.API_KEY ? "configurée" : "absente" });
    }

    try {
      // Tout le reste demande la clé secrète
      const ip = request.headers.get("CF-Connecting-IP") || "";
      if (!isAuthorized(request, env)) {
        if (await essaisRates(env, ip) >= ESSAIS_MAX) return erreur("Trop d'essais de clé ratés : réessaie dans 15 minutes.", 429, "trop_de_tentatives");
        await noterEchec(env, ip);
        return erreur(env.API_KEY ? "Accès refusé : clé invalide" : "Accès refusé : aucune clé n'est configurée dans Cloudflare", 401);
      }
      return await router(request, env, parts);
    } catch (err) {
      if (err instanceof Refus) return erreur(err.message, err.status, err.code);
      console.error("Erreur API", err && err.stack || err);
      return erreur("Erreur serveur : réessaie dans un instant.", 500);
    }
  },
};

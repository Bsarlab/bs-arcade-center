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
//   …      /veille                           veille vidéo : voir veille.js (secrets YOUTUBE_API_KEY et GEMINI_API_KEY)
//   POST   /assistant                        discuter avec l'assistant { messages } (gratuit, ou Claude si ANTHROPIC_API_KEY)

import { creerVeille } from "./veille.js";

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
// L'origine est toujours lue sur la demande elle-même : une variable partagée se mélangeait entre deux appels simultanés.
const origineDe = (request) => request.headers.get("Origin") || "";
function corsHeaders(origine) {
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origineOk(origine)) h["Access-Control-Allow-Origin"] = origine;
  return h;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" },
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
      const r = await env.AI.run(modele, { messages: [{ role: "system", content: consigne }, { role: "user", content: contenu }], max_tokens: max, chat_template_kwargs: { enable_thinking: false } });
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
// Moteur « qualité max » de CHRONOS : Nano Banana (Google), payé avec les crédits Google Cloud de l'abonnement.
// Seuls le texte de la demande et les images jointes partent chez Google : ni le site ni tes coordonnées.
// Clé dans le secret GEMINI_KEY. Objectif : ne JAMAIS payer. Google AI Plus n'offre AUCUN crédit Cloud :
// Nano Banana reste donc coupé tant que la variable GEMINI_CREDITS (crédits offerts par mois, en $) n'est pas posée,
// par exemple 10 avec Google AI Pro. On bloque à 90 % de ce montant pour garder une marge de sécurité.
// GEMINI_PLAFOND peut seulement baisser ce blocage, jamais le dépasser.
const GEMINI_MODELE_DEFAUT = "gemini-3.1-flash-image";
const GEMINI_PRIX_IMAGE = 0.067; // dollars par image 1K (tarif Google, déc. 2026)
const RATIOS = { carre: "1:1", portrait: "3:4", paysage: "4:3", story: "9:16", banniere: "21:9" };
let tableGemini = false;
async function consoGemini(env) {
  if (!tableGemini) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS gemini_conso (mois TEXT PRIMARY KEY, usd REAL NOT NULL DEFAULT 0, images INTEGER NOT NULL DEFAULT 0)").run(); tableGemini = true; }
  const mois = new Date().toISOString().slice(0, 7);
  const r = await env.DB.prepare("SELECT usd, images FROM gemini_conso WHERE mois = ?").bind(mois).first();
  const offerts = Number(env.GEMINI_CREDITS) > 0 ? Number(env.GEMINI_CREDITS) : 0;
  const plafond = Math.min(offerts * 0.9, Number(env.GEMINI_PLAFOND) > 0 ? Number(env.GEMINI_PLAFOND) : Infinity);
  return { actif: !!env.GEMINI_KEY && offerts > 0, mois, depense: Math.round((r?.usd || 0) * 1000) / 1000, images: r?.images || 0, plafond, offerts, prixImage: GEMINI_PRIX_IMAGE };
}
// Cherche une image en base64 n'importe où dans la réponse (l'API Interactions et generateContent n'ont pas la même forme)
function trouverImage(o, prof = 0) {
  if (!o || typeof o !== "object" || prof > 8) return null;
  const mime = o.mime_type || o.mimeType;
  const data = o.data || o.bytesBase64Encoded;
  if (typeof data === "string" && data.length > 200 && (!mime || /^image\//.test(mime))) return { mime: mime || "image/png", data };
  if (o.inlineData || o.inline_data) { const x = trouverImage(o.inlineData || o.inline_data, prof + 1); if (x) return x; }
  for (const v of Array.isArray(o) ? o : Object.values(o)) { const x = trouverImage(v, prof + 1); if (x) return x; }
  return null;
}
async function genererGemini(env, prompt, format, refs) {
  const g = await consoGemini(env);
  if (!g.actif) throw new Refus("Nano Banana est coupé : ton abonnement Google n'inclut pas de crédits Cloud, il serait payant. Klein est gratuit.", 503, "gemini_inactif");
  if (g.depense + GEMINI_PRIX_IMAGE > g.plafond) throw new Refus("Plus de crédits Nano Banana ce mois-ci : ils reviennent le 1er du mois. En attendant, Klein est gratuit.", 429, "plafond_atteint");
  const modele = env.GEMINI_MODELE || GEMINI_MODELE_DEFAUT, ratio = RATIOS[format] || "1:1";
  const images = refs.map((d) => /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(d))).filter(Boolean);
  const entetes = { "x-goog-api-key": env.GEMINI_KEY, "content-type": "application/json" };
  const base = "https://generativelanguage.googleapis.com/v1beta/";
  // 1. API Interactions (la plus récente)
  let rep = await fetch(base + "interactions", { method: "POST", headers: entetes, body: JSON.stringify({
    model: modele,
    input: [{ type: "text", text: prompt }, ...images.map((m) => ({ type: "image", mime_type: m[1], data: m[2] }))],
    response_format: { type: "image", aspect_ratio: ratio, image_size: "1K" },
  }) });
  // 2. Secours : generateContent, si Interactions n'est pas disponible pour ce modèle
  if (rep.status === 404 || rep.status === 400) {
    rep = await fetch(base + `models/${modele}:generateContent`, { method: "POST", headers: entetes, body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }, ...images.map((m) => ({ inline_data: { mime_type: m[1], data: m[2] } }))] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio } },
    }) });
  }
  const corps = await rep.json().catch(() => null);
  if (!rep.ok) {
    const msg = JSON.stringify(corps?.error || corps || rep.status);
    console.error("Gemini", rep.status, msg.slice(0, 500));
    if (rep.status === 401 || rep.status === 403 || /API_KEY_INVALID|PERMISSION/.test(msg)) throw new Refus("Google refuse la clé GEMINI_KEY : vérifie-la dans Cloudflare et que la facturation (crédits) est activée.", 403, "gemini_cle");
    if (rep.status === 429) throw new Refus("Google limite les demandes pour l'instant : réessaie dans une minute.", 429, "gemini_limite");
    if (/SAFETY|blocked|PROHIBITED/i.test(msg)) throw new Refus("Nano Banana a refusé ce prompt : reformule-le.", 400, "contenu_refuse");
    throw new Refus("Nano Banana ne répond pas, réessaie dans un instant.", 502, "atelier_indisponible");
  }
  const img = trouverImage(corps);
  const compter = () => env.DB.prepare("INSERT INTO gemini_conso (mois, usd, images) VALUES (?, ?, 1) ON CONFLICT(mois) DO UPDATE SET usd = usd + excluded.usd, images = images + 1").bind(g.mois, GEMINI_PRIX_IMAGE).run();
  if (!img) { await compter(); console.error("Gemini sans image", JSON.stringify(corps).slice(0, 500)); throw new Refus("Nano Banana n'a pas renvoyé d'image (souvent un prompt refusé) : reformule.", 502, "atelier_indisponible"); }
  await compter();
  return { image: `data:${img.mime};base64,${img.data}`, gemini: await consoGemini(env) };
}
async function atelier(request, env, action) {
  if (!env.AI) throw new Refus("L'IA de Cloudflare n'est pas branchée sur l'API", 503, "ia_inactive");
  if (action === "brief" && request.method === "POST") return briefChronos(request, env);
  if (action === "avis" && request.method === "POST") return avisChronos(request, env);
  if (action === "quota" && request.method === "GET") return json({ ...etatQuota(await consoDuJour(env)), gemini: await consoGemini(env) });
  if (action !== "generer" || request.method !== "POST") throw new Refus("Adresse inconnue", 404);
  const texte = await request.text();
  if (texte.length > 2600000) throw new Refus("Images de référence trop lourdes", 413);
  let corps; try { corps = JSON.parse(texte); } catch { throw new Refus("JSON invalide"); }
  const prompt = court(corps.prompt, 2048);
  if (!prompt) throw new Refus("Décris l'image que tu veux");
  const refsTout = Array.isArray(corps.images) ? corps.images : [];
  if (corps.modele === "nb") {
    const r = await genererGemini(env, prompt, corps.format, refsTout.slice(0, 4));
    const [l, h] = FORMATS[corps.format] || FORMATS.carre;
    return json({ ...r, modele: "nb", largeur: l, hauteur: h, cout: 0, coutUsd: GEMINI_PRIX_IMAGE, quota: { ...etatQuota(await consoDuJour(env)), gemini: r.gemini } });
  }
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
  // Liste légère des créations (images finies) pour les autres outils, comme Idées
  if (quoi === "creations" && m === "GET") {
    const d = await env.DB.prepare("SELECT id, titre, maj, json FROM chronos_disc ORDER BY maj DESC LIMIT 80").all(), l = [];
    for (const r of d.results) { let ms = []; try { ms = JSON.parse(r.json); } catch {}
      for (const x of ms) if (x && x.role === "chronos" && x.etat === "fini" && x.aImage && x.id) l.push({ id: x.id, disc: r.id, titre: r.titre || "", prompt: court(x.prompt, 300), maj: x.debut || r.maj }); }
    l.sort((a, b) => b.maj - a.maj);
    return json({ creations: l.slice(0, 120) });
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


/* =========================================================
   Analyse du site : mesure d'audience anonyme, sans cookie.
   On ne garde ni l'adresse IP ni rien qui identifie quelqu'un :
   un numéro au hasard tiré par le navigateur, la page, le pays (déduit par Cloudflare),
   le type d'appareil et le navigateur.
   ========================================================= */
let tableStats = false;
async function preparerStats(env) {
  if (tableStats) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS stats (id INTEGER PRIMARY KEY, t INTEGER NOT NULL, e TEXT NOT NULL, p TEXT, j TEXT, d INTEGER, v TEXT, s TEXT, ref TEXT, app TEXT, pays TEXT, nav TEXT, moi INTEGER DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS stats_t ON stats (t)"),
  ]);
  tableStats = true;
}
const limiteStats = new Map();
const nettoie = (x, n) => String(x || "").replace(/[\u0000-\u001f<>]/g, "").slice(0, n);
async function noterStat(request, env) {
  if (!origineOk(origineDe(request))) throw new Refus("Origine refusée", 403);
  const ua = request.headers.get("User-Agent") || "";
  if (/bot|crawl|spider|slurp|headless|preview|lighthouse|facebookexternalhit/i.test(ua)) return json({ ok: true });
  const t = await request.text(); if (t.length > 2000) throw new Refus("Trop long", 400);
  let o; try { o = JSON.parse(t); } catch { throw new Refus("Illisible", 400); }
  const e = String(o.e || ""); if (!["vue", "temps", "jeu", "finjeu"].includes(e)) throw new Refus("Type inconnu", 400);
  const s = nettoie(o.s, 16), v = nettoie(o.v, 16);
  if (!/^[a-z0-9]{6,16}$/.test(s) || !/^[a-z0-9]{6,16}$/.test(v)) throw new Refus("Identifiant invalide", 400);
  // au plus 90 évènements par session et par quart d'heure
  const n = Date.now(), l = limiteStats.get(s) || { n: 0, t: n };
  if (n - l.t > 900e3) { l.n = 0; l.t = n; } if (++l.n > 90) return json({ ok: true }); limiteStats.set(s, l);
  if (limiteStats.size > 5000) limiteStats.clear();
  const app = /iPad|Tablet/i.test(ua) ? "tablette" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "ordinateur";
  const nav = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Autre";
  const pays = (request.cf && request.cf.country) || "";
  const d = Math.max(0, Math.min(6 * 3600, Math.round(Number(o.d) || 0)));
  await preparerStats(env);
  await env.DB.prepare("INSERT INTO stats (t, e, p, j, d, v, s, ref, app, pays, nav, moi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(n, e, nettoie(o.p, 120), nettoie(o.j, 40), d, v, s, nettoie(o.r, 80).toLowerCase(), app, nettoie(pays, 4), nav, o.m ? 1 : 0).run();
  if (Math.random() < .01) await env.DB.prepare("DELETE FROM stats WHERE t < ?").bind(n - 400 * 86400e3).run();
  return json({ ok: true });
}
async function lireStats(env, url) {
  await preparerStats(env);
  const jours = Math.max(1, Math.min(400, Number(url.searchParams.get("jours")) || 30));
  const tz = Math.max(-840, Math.min(840, Number(url.searchParams.get("tz")) || 0)); // minutes, comme getTimezoneOffset()
  const sansMoi = url.searchParams.get("moi") === "0";
  const n = Date.now(), debut = n - jours * 86400e3, avant = debut - jours * 86400e3;
  const filtre = sansMoi ? " AND moi = 0" : "", dec = `'${-tz} minutes'`;
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b);
  const resume = (a, z) => q(`SELECT SUM(e = 'vue') AS vues, COUNT(DISTINCT CASE WHEN e = 'vue' THEN v END) AS visiteurs, COUNT(DISTINCT s) AS sessions,
      SUM(e = 'jeu') AS parties, SUM(CASE WHEN e = 'temps' THEN d ELSE 0 END) AS temps, COUNT(DISTINCT CASE WHEN app = 'mobile' THEN v END) AS mobiles,
      SUM(CASE WHEN e = 'finjeu' THEN d ELSE 0 END) AS tempsJeu FROM stats WHERE t >= ? AND t < ?${filtre}`, a, z);
  const r = await env.DB.batch([
    resume(debut, n), resume(avant, debut),
    q(`SELECT date(t / 1000, 'unixepoch', ${dec}) AS jour, SUM(e = 'vue') AS vues, COUNT(DISTINCT CASE WHEN e = 'vue' THEN v END) AS visiteurs, SUM(e = 'jeu') AS parties FROM stats WHERE t >= ?${filtre} GROUP BY jour ORDER BY jour`, debut),
    q(`SELECT CAST(strftime('%w', t / 1000, 'unixepoch', ${dec}) AS INTEGER) AS js, CAST(strftime('%H', t / 1000, 'unixepoch', ${dec}) AS INTEGER) AS h, COUNT(*) AS n FROM stats WHERE t >= ? AND e IN ('vue', 'jeu')${filtre} GROUP BY js, h`, debut),
    q(`SELECT j, SUM(e = 'jeu') AS parties, COUNT(DISTINCT CASE WHEN e = 'jeu' THEN v END) AS joueurs, SUM(CASE WHEN e = 'finjeu' THEN d ELSE 0 END) AS temps, SUM(e = 'finjeu' AND d > 0) AS fins FROM stats WHERE t >= ? AND j != ''${filtre} GROUP BY j ORDER BY parties DESC`, debut),
    q(`SELECT p, COUNT(*) AS vues, COUNT(DISTINCT v) AS visiteurs FROM stats WHERE t >= ? AND e = 'vue'${filtre} GROUP BY p ORDER BY vues DESC LIMIT 12`, debut),
    q(`SELECT ref, COUNT(DISTINCT s) AS n FROM stats WHERE t >= ? AND e = 'vue' AND ref != ''${filtre} GROUP BY ref ORDER BY n DESC LIMIT 8`, debut),
    q(`SELECT pays, COUNT(DISTINCT v) AS n FROM stats WHERE t >= ? AND pays != ''${filtre} GROUP BY pays ORDER BY n DESC LIMIT 8`, debut),
    q(`SELECT app, COUNT(DISTINCT v) AS n FROM stats WHERE t >= ?${filtre} GROUP BY app ORDER BY n DESC`, debut),
    q(`SELECT nav, COUNT(DISTINCT v) AS n FROM stats WHERE t >= ?${filtre} GROUP BY nav ORDER BY n DESC`, debut),
    q(`SELECT COUNT(DISTINCT v) AS n FROM stats WHERE t >= ?${filtre}`, n - 5 * 60e3),
    q(`SELECT t, e, p, j, d, app, pays, moi FROM stats WHERE e IN ('vue', 'jeu')${filtre} ORDER BY t DESC LIMIT 30`),
    q("SELECT MIN(t) AS t FROM stats"),
    q(`SELECT COUNT(DISTINCT v) AS n FROM stats WHERE t >= ? AND e = 'vue'${filtre} AND v IN (SELECT v FROM stats WHERE t < ? AND e = 'vue')`, debut, debut),
  ]);
  let total = {}; try { (await env.DB.prepare("SELECT jeu, n FROM jeux_parties").all()).results.forEach((x) => (total[x.jeu] = x.n)); } catch {}
  const R = (i) => r[i].results;
  return json({ jours, maintenant: n, depuis: R(12)[0]?.t || null, resume: R(0)[0], precedent: R(1)[0], parJour: R(2), heures: R(3), jeux: R(4), pages: R(5), sources: R(6),
    pays: R(7), appareils: R(8), navigateurs: R(9), enDirect: R(10)[0]?.n || 0, derniers: R(11), fideles: R(13)[0]?.n || 0, partiesTotal: total });
}

// Compteur public de parties : la galaxie du site grossit les planètes les plus jouées.
// Une même personne ne compte qu'une partie par jeu toutes les 30 minutes (adresse IP hachée, jamais stockée en clair).
let tableParties = false;
async function routesPubliques(request, env, parts) {
  if (!tableParties) {
    await env.DB.batch([
      env.DB.prepare("CREATE TABLE IF NOT EXISTS jeux_parties (jeu TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS parties_recentes (cle TEXT PRIMARY KEY, t INTEGER NOT NULL)"),
    ]);
    tableParties = true;
  }
  if (parts[1] === "parties" && request.method === "GET") {
    const r = await env.DB.prepare("SELECT jeu, n FROM jeux_parties").all(), o = {};
    r.results.forEach((x) => { o[x.jeu] = x.n; });
    return json({ parties: o });
  }
  if (parts[1] === "partie" && parts[2] && request.method === "POST") {
    const jeu = parts[2];
    if (!/^[a-z0-9_-]{3,40}$/i.test(jeu)) throw new Refus("Jeu inconnu");
    if (!origineOk(origineDe(request))) throw new Refus("Origine refusée", 403);
    const ip = request.headers.get("CF-Connecting-IP") || "";
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + jeu));
    const cle = [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
    const maintenant = Date.now();
    const deja = await env.DB.prepare("SELECT t FROM parties_recentes WHERE cle = ?").bind(cle).first();
    if (deja && maintenant - deja.t < 30 * 60e3) return json({ ok: true, compte: false });
    await env.DB.batch([
      env.DB.prepare("INSERT INTO parties_recentes (cle, t) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET t = excluded.t").bind(cle, maintenant),
      env.DB.prepare("INSERT INTO jeux_parties (jeu, n) VALUES (?, 1) ON CONFLICT(jeu) DO UPDATE SET n = n + 1").bind(jeu),
      env.DB.prepare("DELETE FROM parties_recentes WHERE t < ?").bind(maintenant - 86400e3),
    ]);
    return json({ ok: true, compte: true });
  }
  // Analyse du site : un évènement anonyme (page vue, temps passé, partie lancée…)
  if (parts[1] === "stat" && request.method === "POST") return noterStat(request, env);
  // Kickoff du midi : le match en direct, visible par tous les visiteurs
  if (parts[1] === "kickoff" && parts[2] === "direct" && request.method === "GET") {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS kickoff_direct (id INTEGER PRIMARY KEY, json TEXT NOT NULL, maj INTEGER NOT NULL)").run();
    const r = await env.DB.prepare("SELECT json, maj FROM kickoff_direct WHERE id = 1").first();
    const rep = new Response(JSON.stringify({ maj: r ? r.maj : 0, maintenant: Date.now(), direct: r ? JSON.parse(r.json) : null }), { headers: { "Content-Type": "application/json; charset=utf-8" } });
    rep.headers.set("Cache-Control", "no-store");
    return rep;
  }
  // Kickoff du midi : tout ce qui concerne les joueurs (fiches, photos, matchs, tournoi) est visible par tous les visiteurs, en lecture seule
  if (parts[1] === "kickoff" && request.method === "GET") {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS sauvegardes (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL, maj INTEGER NOT NULL)").run();
    const r = await env.DB.prepare("SELECT valeur, maj FROM sauvegardes WHERE cle = 'kickoff'").first();
    if (!r) return json({ maj: 0, valeur: null });
    const v = JSON.parse(r.valeur), pub = {};
    for (const k of ["players", "matches", "tournoi", "colorMode", "supprimes", "t"]) if (v[k] !== undefined) pub[k] = v[k];
    const rep = json({ maj: r.maj, valeur: pub });
    rep.headers.set("Cache-Control", "public, max-age=20");
    return rep;
  }
  if (parts[1] === "ttb" && request.method === "POST") return tickTockBoom(request, env, parts[2]);
  throw new Refus("Adresse inconnue", 404);
}

// =========================================================
// TICK TOCK BOOM : le « bot » du jeu (public, utilisé par les joueurs du site)
//   POST /public/ttb/manche  { deja: [thèmes déjà joués] }       -> { theme, lettre, exemples }
//   POST /public/ttb/valider { theme, lettre, mot, deja: [mots] } -> { ok, raison, forme }
// Limité à 400 appels par heure et par adresse, pour garder le quota gratuit de l'IA.
// =========================================================
const THEMES_TTB = ["Sportif ou sportive", "Film", "Série", "Métier", "Animal", "Pays", "Ville", "Marque", "Chanteur ou groupe", "Personnage de dessin animé", "Jeu vidéo", "Plat ou aliment", "Fruit ou légume", "Objet de la maison", "Célébrité française", "Footballeur", "Super-héros", "Moyen de transport", "Instrument de musique", "Partie du corps", "Prénom", "Personnage historique", "Voiture (marque ou modèle)", "Boisson", "Sport", "Vêtement", "Application ou site web", "Youtubeur ou streamer", "Dessert", "Personnage de jeu vidéo"];
const LETTRES_TTB = "ABCDEFGLMPRST".split("");
async function quotaTtb(request, env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS ttb_quota (cle TEXT PRIMARY KEY, heure INTEGER NOT NULL, n INTEGER NOT NULL)").run();
  const ip = request.headers.get("CF-Connecting-IP") || "", heure = Math.floor(Date.now() / 3600e3);
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ttb|" + ip));
  const cle = [...new Uint8Array(h)].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await env.DB.prepare("INSERT INTO ttb_quota (cle, heure, n) VALUES (?, ?, 1) ON CONFLICT(cle) DO UPDATE SET n = CASE WHEN heure = excluded.heure THEN n + 1 ELSE 1 END, heure = excluded.heure RETURNING n").bind(cle, heure).first();
  if (r && r.n > 400) throw new Refus("Le bot fait une pause : trop de parties cette heure-ci", 429);
}
async function iaCourte(env, consigne, texte, max) {
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await Promise.race([
        env.AI.run(modele, { messages: [{ role: "system", content: consigne }, { role: "user", content: texte }], max_tokens: max, temperature: 0.4, chat_template_kwargs: { enable_thinking: false } }),
        new Promise((_, non) => setTimeout(() => non(new Error("trop long")), 12000)),
      ]);
      const t = String(typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
      if (t) return t;
    } catch {}
  }
  return "";
}
async function tickTockBoom(request, env, action) {
  if (!origineOk(origineDe(request))) throw new Refus("Origine refusée", 403);
  await quotaTtb(request, env);
  const c = await lireCorps(request);
  const sansAcc = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (action === "manche") {
    const deja = (Array.isArray(c.deja) ? c.deja : []).slice(-20).map((x) => court(x, 60));
    // garder: "theme" (nouvelle lettre, même thème) ou "lettre" (nouveau thème, même lettre) : le défi change à chaque joueur
    const garderTheme = c.garder === "theme" && c.theme ? court(c.theme, 60) : "", garderLettre = c.garder === "lettre" && /^[A-Z]$/i.test(c.lettre || "") ? String(c.lettre).toUpperCase() : "";
    const tirerTheme = () => { const libres = THEMES_TTB.filter((t) => !deja.includes(t)); return (libres.length ? libres : THEMES_TTB)[Math.floor(Math.random() * (libres.length || THEMES_TTB.length))]; };
    const lettresDeja = (Array.isArray(c.lettres) ? c.lettres : []).map((x) => String(x).toUpperCase());
    const tirerLettre = () => { const l = LETTRES_TTB.filter((x) => !lettresDeja.includes(x)); return (l.length ? l : LETTRES_TTB)[Math.floor(Math.random() * (l.length || LETTRES_TTB.length))]; };
    // le bot vérifie qu'il existe assez de réponses connues avant de proposer le défi
    for (let essai = 0; essai < 3; essai++) {
      const theme = garderTheme || tirerTheme(), lettre = garderLettre || tirerLettre();
      if (!env.AI) return json({ theme, lettre, exemples: [] });
      const t = await iaCourte(env, "Tu es l'arbitre d'un jeu de mots français. Donne jusqu'à 8 réponses très connues du grand public en France, qui correspondent au thème et commencent par la lettre donnée (on accepte un nom de famille ou un nom connu). Réponds uniquement par la liste, séparée par des virgules, sans phrase. Si tu en connais moins de 3, réponds AUCUNE.", `Thème : ${theme}\nLettre : ${lettre}`, 120);
      const exemples = /AUCUNE/i.test(t) ? [] : t.split(/[,\n]/).map((x) => x.replace(/^[-•*\d.\s]+/, "").trim()).filter((x) => x && sansAcc(x)[0]?.toUpperCase() === lettre).slice(0, 8);
      if (exemples.length >= 3) return json({ theme, lettre, exemples });
    }
    return json({ theme: garderTheme || tirerTheme(), lettre: garderLettre || "M", exemples: [] });
  }
  if (action === "valider") {
    const theme = court(c.theme, 60), lettre = String(c.lettre || "").toUpperCase().slice(0, 1), mot = court(c.mot, 60);
    const deja = (Array.isArray(c.deja) ? c.deja : []).slice(-60).map((x) => court(x, 60));
    if (!mot || mot.replace(/[^\p{L}\p{N}]/gu, "").length < 2) return json({ ok: false, raison: "Trop court" });
    if (!env.AI) return json({ ok: sansAcc(mot)[0]?.toUpperCase() === lettre, raison: "", forme: mot });
    const t = await iaCourte(env, `Tu es l'arbitre souple et juste d'un jeu de mots français entre amis. On te donne un thème, une lettre et la réponse d'un joueur.
Accepte la réponse si elle désigne vraiment quelque chose du thème, et que ce nom commence par la lettre : soit la réponse elle-même, soit le nom connu qu'elle désigne. Les surnoms, abréviations et sigles connus sont acceptés (CR7 désigne Ronaldo, GOT désigne Game of Thrones, PSG désigne le Paris Saint-Germain). Pardonne les petites fautes d'orthographe et l'absence d'accents. Refuse ce qui n'existe pas, ce qui est hors thème, ou ce qui désigne une réponse déjà donnée.
Réponds sur une seule ligne, exactement : OUI | nom complet reconnu   ou   NON | raison en 6 mots maximum`, `Thème : ${theme}\nLettre : ${lettre}\nRéponse du joueur : ${mot}\nDéjà donné dans la partie : ${deja.join(", ") || "rien"}`, 40);
    const m = /^\s*(OUI|NON)\s*[|:–-]?\s*(.*)$/im.exec(t);
    if (!m) return json({ ok: sansAcc(mot)[0]?.toUpperCase() === lettre, raison: "", forme: mot, secours: true });
    const ok = m[1].toUpperCase() === "OUI", forme = ok ? court(m[2], 60) || mot : "";
    // une réponse déjà donnée (sous un autre nom) reste refusée
    if (ok && deja.some((d) => sansAcc(d).toLowerCase() === sansAcc(forme).toLowerCase())) return json({ ok: false, raison: "Déjà donné" });
    return json({ ok, raison: ok ? "" : court(m[2], 60), forme });
  }
  throw new Refus("Adresse inconnue", 404);
}

// =========================================================
// IDÉES : les idées gardées de Baptiste (jeux, améliorations de l'API) et un générateur avec l'IA gratuite.
// Une idée = { id, type: "jeu" | "api" | "perso", titre, statut, json (fiche complète), cree, maj }
// =========================================================
let tableIdees = false;
const STATUTS_IDEE = ["a-creuser", "en-cours", "fait"];
async function preparerIdees(env) {
  if (tableIdees) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS idees (id TEXT PRIMARY KEY, type TEXT NOT NULL, titre TEXT NOT NULL, statut TEXT NOT NULL, json TEXT NOT NULL, cree INTEGER NOT NULL, maj INTEGER NOT NULL)").run();
  tableIdees = true;
}
// Nettoie une fiche d'idée (venue de l'IA ou du navigateur) : seulement du texte, de taille raisonnable
function ficheIdee(o) {
  const t = (v, n) => String(v ?? "").replace(/\s+\n/g, "\n").trim().slice(0, n);
  const f = {
    titre: t(o?.titre, 80) || "Idée sans titre",
    resume: t(o?.resume, 900),
    fiche: t(o?.fiche, 160),
    sections: (Array.isArray(o?.sections) ? o.sections : []).slice(0, 12).map((x) => ({ titre: t(x?.titre, 60), texte: t(x?.texte, 1800) })).filter((x) => x.titre && x.texte),
    personnages: (Array.isArray(o?.personnages) ? o.personnages : []).slice(0, 6).map((x) => ({ nom: t(x?.nom, 60), description: t(x?.description, 300), prompt: t(x?.prompt, 600) })).filter((x) => x.nom),
    etapes: (Array.isArray(o?.etapes) ? o.etapes : []).slice(0, 10).map((x) => t(x, 240)).filter(Boolean),
  };
  if (o?.notes !== undefined) f.notes = t(o.notes, 4000);
  if (Number.isFinite(+o?.ordre)) f.ordre = Math.round(+o.ordre);   // place dans sa colonne du kanban
  // créations CHRONOS rattachées à l'idée (seulement leur identifiant et leur titre)
  if (Array.isArray(o?.visuels)) f.visuels = o.visuels.slice(0, 16).filter((v) => /^[a-z0-9]{4,40}$/i.test(v?.id || "")).map((v) => ({ id: v.id, titre: t(v.titre, 120) }));
  return f;
}
const CONSIGNE_IDEES = `Tu es le directeur créatif du site de jeux et de l'espace privé de Baptiste. Baptiste crée des petits jeux web (navigateur, souvent 3D avec Three.js, souvent multijoueur entre collègues avec un code de salon), un espace privé avec des outils perso (Kickoff du midi pour Rocket League, CHRONOS qui crée des images et des modèles 3D, Courses & repas), et une API Cloudflare (Workers, base D1, IA gratuite Workers AI).
Tu proposes UNE idée originale, concrète et réalisable par une seule personne aidée par une IA. Pas de lieux communs : donne des détails précis, des exemples de situations, des chiffres de jeu (durée, nombre de joueurs, points).
Réponds en français, tutoie Baptiste. Pas de JSON, pas de markdown en gras. Respecte EXACTEMENT ce format, chaque balise au début d'une ligne :
TITRE: nom court et accrocheur
FICHE: type · joueurs · durée · style (une seule ligne)
RESUME: 3 ou 4 phrases qui donnent envie
## Titre de section
Texte de la section (plusieurs phrases)
## Titre de section suivante
Texte…
PERSONNAGE: nom | une phrase de description | description visuelle détaillée pour CHRONOS (apparence, tenue, pose, style de rendu, fond)
ETAPE: une étape concrète pour le construire
(une ligne PERSONNAGE par personnage, une ligne ETAPE par étape)`;
const CONSIGNE_JEU = `Type demandé : un NOUVEAU JEU. Sections, dans cet ordre : "Comment on joue" (boucle de jeu, contrôles, objectif, comment on gagne), "Modes", "Ce qui le rend unique", "Ambiance et direction artistique", "Ce qu'on pourrait ajouter ensuite" (au moins 4 idées), "Pour le mettre sur le site" (fichiers, multijoueur, planète dans la galaxie, taille du chantier). 3 à 5 lignes PERSONNAGE. 6 à 8 lignes ETAPE.`;
const CONSIGNE_API = `Type demandé : une AMÉLIORATION de l'espace privé ou de l'API (nouvel outil, nouvelle fonction, automatisation…). Sections, dans cet ordre : "Le problème qu'elle règle", "Comment ça marche" (avec un exemple d'utilisation), "Ce qu'on voit à l'écran", "Côté API" (routes, données gardées, IA gratuite si utile), "Ce qu'on pourrait ajouter ensuite" (au moins 3 idées), "Taille du chantier". Lignes PERSONNAGE seulement si des visuels à créer avec CHRONOS sont utiles (icônes, illustrations, mascotte). 5 à 7 lignes ETAPE.`;
const CONSIGNE_DETAIL = `On te donne une idée déjà écrite. Garde le même titre et la même idée, mais rends la fiche beaucoup plus complète : développe chaque section (au moins 5 phrases chacune, avec des exemples précis, des chiffres, des cas particuliers), ajoute les sections utiles qui manquent (équilibrage, progression, sons, interface, risques…), 4 à 6 lignes PERSONNAGE avec une description visuelle très détaillée, et 8 à 12 lignes ETAPE. Même format exact.`;
// Lit la réponse balisée de l'IA (accepte aussi un JSON, au cas où le modèle en renvoie un)
function lireIdeeIA(t) {
  t = String(t || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/\*\*/g, "").trim();
  if (/^\s*[{`]/.test(t)) { const m = /\{[\s\S]*\}/.exec(t); if (m) try { const o = JSON.parse(m[0]); if (o && (o.titre || o.resume)) return ficheIdee(o); } catch {} }
  const o = { sections: [], personnages: [], etapes: [] }; let section = null;
  for (const brute of t.split(/\r?\n/)) {
    const l = brute.trim(); if (!l) { if (section) section.texte += "\n"; continue; }
    let m;
    if ((m = /^TITRE\s*:\s*(.+)/i.exec(l))) { o.titre = m[1]; section = null; }
    else if ((m = /^FICHE\s*:\s*(.+)/i.exec(l))) { o.fiche = m[1]; section = null; }
    else if ((m = /^R[ÉE]SUM[ÉE]\s*:\s*(.+)/i.exec(l))) { o.resume = m[1]; section = { titre: "", texte: "" }; section.resume = true; }
    else if ((m = /^#{1,4}\s*(.+)/.exec(l))) { section = { titre: m[1].replace(/[:#]+$/, "").trim(), texte: "" }; o.sections.push(section); }
    else if ((m = /^PERSONNAGE\s*:\s*(.+)/i.exec(l))) { const [nom, description, prompt] = m[1].split("|").map((x) => x.trim()); o.personnages.push({ nom, description: description || "", prompt: prompt || description || "" }); section = null; }
    else if ((m = /^[ÉE]TAPE\s*:\s*(.+)/i.exec(l))) { o.etapes.push(m[1]); section = null; }
    else if (section && section.resume) o.resume += " " + l;
    else if (section) section.texte += /^[-•*]\s+/.test(l) ? (section.texte ? "\n" : "") + l.replace(/^[-•*]\s+/, "• ") : (section.texte && !section.texte.endsWith("\n") ? " " : "") + l;
  }
  o.sections.forEach((x) => { x.texte = x.texte.replace(/\n{2,}/g, "\n").trim(); });
  return o.titre && (o.resume || o.sections.length) ? ficheIdee(o) : null;
}
// Une idée déjà écrite, remise dans le même format texte (pour « Plus de détails »)
function ideeEnTexte(f) {
  return [`TITRE: ${f.titre}`, `FICHE: ${f.fiche || ""}`, `RESUME: ${f.resume || ""}`, ...(f.sections || []).flatMap((x) => [`## ${x.titre}`, x.texte]),
    ...(f.personnages || []).map((x) => `PERSONNAGE: ${x.nom} | ${x.description} | ${x.prompt}`), ...(f.etapes || []).map((x) => `ETAPE: ${x}`)].join("\n");
}
// Appel à l'IA avec une limite de temps, pour ne jamais faire attendre sans fin
async function texteIdee(env, consigne, contenu, max) {
  let derniere = null;
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await Promise.race([
        env.AI.run(modele, { messages: [{ role: "system", content: consigne }, { role: "user", content: contenu }], max_tokens: max, chat_template_kwargs: { enable_thinking: false } }),
        new Promise((_, non) => setTimeout(() => non(new Error("trop long")), 75000)),
      ]);
      const t = typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content || r?.output_text || (r?.response ? JSON.stringify(r.response) : "");
      const f = lireIdeeIA(t);
      if (f) return f;
      derniere = new Error("réponse illisible de " + modele + " : " + String(t).slice(0, 120));
    } catch (e) { derniere = e; }
  }
  console.error("Idées", String(derniere));
  throw derniere || new Error("vide");
}
async function idees(request, env, id) {
  if (!env.DB) throw new Refus("Base de données non reliée", 500);
  await preparerIdees(env);
  const m = request.method;
  const ligne = (r) => ({ id: r.id, type: r.type, titre: r.titre, statut: r.statut, cree: r.cree, maj: r.maj, ...JSON.parse(r.json || "{}") });

  if (id === "generer") {
    if (m !== "POST") throw new Refus("Méthode non gérée", 405);
    if (!env.AI) throw new Refus("L'IA gratuite n'est pas reliée à l'API", 503);
    const c = await lireCorps(request);
    const envie = court(c.envie, 400);
    // La demande écrite passe avant le bouton : « un outil pour l'API » donne une amélioration, même si « Nouveau jeu » était choisi
    const veutOutil = /\b(outil|api|espace|back-?office|admin|améliorer|amélioration|fonction|automatis|tableau de bord|appli)/i.test(envie);
    const veutJeu = /\b(jeu|jeux|game|multijoueur|joueurs?)\b/i.test(envie);
    const type = c.detailler ? (c.type === "api" ? "api" : "jeu") : veutOutil && !veutJeu ? "api" : veutJeu && !veutOutil ? "jeu" : c.type === "api" ? "api" : "jeu";
    const existants = (Array.isArray(c.existants) ? c.existants : []).slice(0, 40).map((x) => court(x, 60)).filter(Boolean);
    const dejaGardees = (await env.DB.prepare("SELECT titre FROM idees ORDER BY maj DESC LIMIT 30").all()).results.map((r) => r.titre);
    let consigne = CONSIGNE_IDEES + "\n" + (type === "api" ? CONSIGNE_API : CONSIGNE_JEU), contenu;
    if (c.detailler) {
      consigne = CONSIGNE_IDEES + "\n" + CONSIGNE_DETAIL;
      contenu = "Idée à développer :\n" + ideeEnTexte(ficheIdee(c.detailler)).slice(0, 9000);
    } else {
      contenu = [
        envie ? `DEMANDE DE BAPTISTE, À RESPECTER EN PRIORITÉ (le sujet, le type d'idée et chaque contrainte qu'elle contient) : « ${envie} »` : "Aucune contrainte : surprends-le.",
        existants.length ? `Ce qui existe déjà (ne le repropose pas, mais tu peux t'en servir) : ${existants.join(", ")}` : "",
        dejaGardees.length ? `Idées déjà gardées (propose autre chose) : ${dejaGardees.join(", ")}` : "",
        `Graine de variété : ${Math.random().toString(36).slice(2, 8)}`,
      ].filter(Boolean).join("\n");
    }
    let fiche = null;
    try { fiche = await texteIdee(env, consigne, contenu, c.detailler ? 4500 : 3200); } catch {}
    if (!fiche) throw new Refus("L'IA n'a pas réussi à écrire l'idée : réessaie dans un instant.", 502);
    return json({ ok: true, type, idee: fiche });
  }

  if (!id) {
    if (m === "GET") return json({ idees: (await env.DB.prepare("SELECT * FROM idees ORDER BY maj DESC LIMIT 300").all()).results.map(ligne) });
    if (m === "POST") {
      const c = await lireCorps(request);
      const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM idees").first();
      if (n >= 300) throw new Refus("300 idées maximum : fais un peu de tri");
      const f = ficheIdee(c), type = ["jeu", "api", "perso"].includes(c.type) ? c.type : "perso", statut = STATUTS_IDEE.includes(c.statut) ? c.statut : "a-creuser";
      const nid = nouvelId(), t = Date.now();
      await env.DB.prepare("INSERT INTO idees (id, type, titre, statut, json, cree, maj) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(nid, type, f.titre, statut, JSON.stringify(f), t, t).run();
      return json(ligne({ id: nid, type, titre: f.titre, statut, json: JSON.stringify(f), cree: t, maj: t }), 201);
    }
    throw new Refus("Méthode non gérée", 405);
  }

  const r = await env.DB.prepare("SELECT * FROM idees WHERE id = ?").bind(id).first();
  if (!r) throw new Refus("Idée introuvable", 404);
  if (m === "GET") return json(ligne(r));
  if (m === "PUT") {
    const c = await lireCorps(request), avant = JSON.parse(r.json || "{}");
    const f = ficheIdee({ ...avant, ...c }), statut = STATUTS_IDEE.includes(c.statut) ? c.statut : r.statut, t = Date.now();
    await env.DB.prepare("UPDATE idees SET titre = ?, statut = ?, json = ?, maj = ? WHERE id = ?").bind(f.titre, statut, JSON.stringify(f), t, id).run();
    return json(ligne({ ...r, titre: f.titre, statut, json: JSON.stringify(f), maj: t }));
  }
  if (m === "DELETE") { await env.DB.prepare("DELETE FROM idees WHERE id = ?").bind(id).run(); return json({ ok: true }); }
  throw new Refus("Méthode non gérée", 405);
}

// =========================================================
// MEMO-SYNTH : une liste de mots → recherche sur Wikipédia et le Wiktionnaire → une fiche claire par mot (IA gratuite).
// Les fiches sont gardées (modifiables, supprimables). Chaque jour, un « mot du jour » arrive sur l'accueil de l'espace.
// =========================================================
let tablesMemo = false;
async function preparerMemo(env) {
  if (tablesMemo) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS memo_fiches (id TEXT PRIMARY KEY, mot TEXT NOT NULL, json TEXT NOT NULL, cree INTEGER NOT NULL, maj INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS memo_jour (date TEXT PRIMARY KEY, json TEXT NOT NULL, ferme INTEGER NOT NULL DEFAULT 0, fiche TEXT)"),
  ]);
  tablesMemo = true;
}
const UA_WIKI = { "User-Agent": "baptsrlbt-api/1.0 (espace perso de baptsrlbt.fr)", "Accept": "application/json" };
async function wiki(hote, params) {
  const u = `https://${hote}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", ...params });
  const r = await Promise.race([fetch(u, { headers: UA_WIKI }), new Promise((_, non) => setTimeout(() => non(new Error("délai")), 9000))]);
  if (!r.ok) throw new Error("Wikipédia " + r.status);
  return r.json();
}
// Ce que le web dit d'un mot : les meilleurs articles Wikipédia (début de l'article principal) + la définition du Wiktionnaire
async function chercherSurLeWeb(mot) {
  const sources = [], textes = [];
  try {
    const rech = await wiki("fr.wikipedia.org", { action: "query", list: "search", srsearch: mot, srlimit: "3" });
    const titres = (rech.query?.search || []).map((x) => x.title);
    if (titres.length) {
      const pr = await wiki("fr.wikipedia.org", { action: "query", prop: "extracts", explaintext: "1", exchars: "5000", titles: titres[0] });
      const p0 = pr.query?.pages?.[0];
      if (p0?.extract) { textes.push(`[Wikipédia : ${p0.title}]\n${p0.extract}`); sources.push({ titre: "Wikipédia : " + p0.title, url: "https://fr.wikipedia.org/wiki/" + encodeURIComponent(p0.title.replace(/ /g, "_")) }); }
      if (titres.length > 1) {
        const au = await wiki("fr.wikipedia.org", { action: "query", prop: "extracts", exintro: "1", explaintext: "1", exlimit: "2", titles: titres.slice(1).join("|") });
        for (const p of au.query?.pages || []) if (p.extract) { textes.push(`[Wikipédia : ${p.title}]\n${p.extract.slice(0, 1500)}`); sources.push({ titre: "Wikipédia : " + p.title, url: "https://fr.wikipedia.org/wiki/" + encodeURIComponent(p.title.replace(/ /g, "_")) }); }
      }
    }
  } catch {}
  try {
    const wk = await wiki("fr.wiktionary.org", { action: "query", prop: "extracts", explaintext: "1", exchars: "1800", titles: mot.toLowerCase() });
    const p = wk.query?.pages?.[0];
    if (p?.extract) { textes.push(`[Wiktionnaire : ${p.title}]\n${p.extract}`); sources.push({ titre: "Wiktionnaire : " + p.title, url: "https://fr.wiktionary.org/wiki/" + encodeURIComponent(p.title) }); }
  } catch {}
  return { contexte: textes.join("\n\n").slice(0, 9000), sources };
}
const CONSIGNE_MEMO = `Tu écris des fiches de connaissance pour Baptiste, curieux, qui veut comprendre vite et retenir. On te donne un mot ou un sujet, et des extraits trouvés sur le web (Wikipédia, Wiktionnaire). Appuie-toi d'abord sur ces extraits ; n'invente aucun fait, aucun chiffre, aucune date. Si les extraits sont vides ou hors sujet, dis seulement ce qui est sûr et général.
Réponds en français, tutoie Baptiste, phrases claires. Pas de JSON, pas de gras. Respecte EXACTEMENT ce format, chaque balise au début d'une ligne :
TITRE: le mot ou le sujet, bien orthographié
RESUME: 2 ou 3 phrases : ce que c'est, dit simplement
## Ce que c'est
explication claire, avec le sens précis (et l'origine du mot si elle est connue)
## L'essentiel à savoir
4 à 6 points, chacun sur une ligne commençant par "- "
## Exemples
2 ou 3 exemples concrets ou phrases d'usage, chacun sur une ligne commençant par "- "
## À retenir
une seule phrase facile à mémoriser
TAG: un à trois mots-clés de thème (ex. science, histoire, langue, tech, culture), séparés par des virgules`;
function lireFicheMemo(t, mot, sources) {
  t = String(t || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/\*\*/g, "").trim();
  const o = { mot, titre: "", resume: "", sections: [], tags: [], sources: sources || [] }; let section = null;
  for (const brute of t.split(/\r?\n/)) {
    const l = brute.trim(); if (!l) continue; let m;
    if ((m = /^TITRE\s*:\s*(.+)/i.exec(l))) { o.titre = m[1]; section = null; }
    else if ((m = /^R[ÉE]SUM[ÉE]\s*:\s*(.+)/i.exec(l))) { o.resume = m[1]; section = "resume"; }
    else if ((m = /^#{1,4}\s*(.+)/.exec(l))) { section = { titre: m[1].replace(/[:#]+$/, "").trim(), texte: "" }; o.sections.push(section); }
    else if ((m = /^TAGS?\s*:\s*(.+)/i.exec(l))) { o.tags = m[1].split(/[,;]/).map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 3); section = null; }
    else if (section === "resume") o.resume += " " + l;
    else if (section) section.texte += (section.texte ? "\n" : "") + l.replace(/^[-•*]\s+/, "• ");
  }
  return o.titre && (o.resume || o.sections.length) ? ficheMemo(o) : null;
}
function ficheMemo(o) {
  const t = (v, n) => String(v ?? "").trim().slice(0, n);
  return {
    mot: t(o?.mot || o?.titre, 80), titre: t(o?.titre || o?.mot, 100) || "Sans titre", resume: t(o?.resume, 900),
    sections: (Array.isArray(o?.sections) ? o.sections : []).slice(0, 10).map((x) => ({ titre: t(x?.titre, 60), texte: t(x?.texte, 3000) })).filter((x) => x.titre && x.texte),
    tags: (Array.isArray(o?.tags) ? o.tags : []).slice(0, 5).map((x) => t(x, 30).toLowerCase()).filter(Boolean),
    sources: (Array.isArray(o?.sources) ? o.sources : []).slice(0, 6).filter((x) => /^https:\/\/fr\.(wikipedia|wiktionary)\.org\//.test(x?.url || "")).map((x) => ({ titre: t(x.titre, 120), url: t(x.url, 400) })),
    notes: t(o?.notes, 4000),
    // les fiches quotidiennes sont rangées à part, dans le dossier « Fiche quotidienne »
    dossier: o?.dossier === "quotidienne" ? "quotidienne" : "",
    jour: /^\d{4}-\d{2}-\d{2}$/.test(o?.jour || "") ? o.jour : "",
  };
}
async function ecrireFicheMemo(env, mot) {
  const { contexte, sources } = await chercherSurLeWeb(mot);
  let derniere = null;
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await Promise.race([
        env.AI.run(modele, { messages: [{ role: "system", content: CONSIGNE_MEMO }, { role: "user", content: `Mot ou sujet : « ${mot} »\n\nExtraits trouvés sur le web :\n${contexte || "(aucun extrait trouvé)"}` }], max_tokens: 1600, chat_template_kwargs: { enable_thinking: false } }),
        new Promise((_, non) => setTimeout(() => non(new Error("trop long")), 60000)),
      ]);
      const texte = typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content || "";
      const f = lireFicheMemo(texte, mot, sources);
      if (f) return f;
      derniere = new Error("réponse illisible");
    } catch (e) { derniere = e; }
  }
  throw derniere || new Error("vide");
}
const dateParis = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
// Des notions précises de culture générale : plus recherchées qu'un mot banal, mais compréhensibles sans être spécialiste
const THEMES_JOUR = [
  "un biais cognitif ou un effet psychologique qui porte un nom", "un paradoxe ou une expérience de pensée célèbre", "une loi ou un principe qui porte le nom de quelqu'un (loi de Murphy, principe de Peter…)",
  "un épisode d'histoire précis et méconnu", "un personnage historique moins connu au destin étonnant", "une expression française et son origine historique précise",
  "un mot savant qu'on croise dans les articles sans toujours le comprendre", "un phénomène physique ou chimique qui porte un nom (effet Doppler, effet Mpemba…)", "un phénomène naturel rare ou spectaculaire",
  "une notion d'économie ou de finance utile à connaître", "une notion de droit ou de fonctionnement des institutions", "un courant philosophique ou une idée d'un philosophe",
  "un mouvement artistique ou une technique d'art", "une découverte scientifique et l'histoire de sa découverte", "une stratégie ou un concept de théorie des jeux",
  "un lieu étrange ou méconnu dans le monde", "un animal aux capacités surprenantes", "un syndrome ou un phénomène du cerveau qui porte un nom",
  "une erreur ou un accident célèbre de l'histoire", "un concept de marketing ou de vente qui porte un nom", "une notion de géopolitique", "une figure de style ou un procédé rhétorique",
  "une invention ou une technologie et l'histoire de son inventeur", "un mythe antique moins connu et sa portée", "une notion d'automobile ou de mécanique expliquée simplement",
];
async function motDuJour(env) {
  const date = dateParis();
  const deja = await env.DB.prepare("SELECT date FROM memo_jour WHERE date = ?").bind(date).first();
  if (deja) return;
  const passes = (await env.DB.prepare("SELECT json FROM memo_jour ORDER BY date DESC LIMIT 60").all()).results.map((r) => { try { return JSON.parse(r.json).mot; } catch { return ""; } }).filter(Boolean);
  const mes = (await env.DB.prepare("SELECT mot FROM memo_fiches ORDER BY maj DESC LIMIT 60").all()).results.map((r) => r.mot);
  const themesRecents = (await env.DB.prepare("SELECT json FROM memo_jour ORDER BY date DESC LIMIT 10").all()).results.map((r) => { try { return JSON.parse(r.json).theme; } catch { return ""; } });
  const libres = THEMES_JOUR.filter((t) => !themesRecents.includes(t));
  const theme = (libres.length ? libres : THEMES_JOUR)[Math.floor(Math.random() * (libres.length || THEMES_JOUR.length))];
  let mot = "";
  try {
    const r = await env.AI.run(MODELES_GRATUITS[0], { messages: [
      { role: "system", content: "Tu choisis UNE notion pour la fiche du jour d'un adulte curieux qui veut enrichir sa culture générale. Elle doit être précise et porter un vrai nom (un effet, un paradoxe, une loi, un événement, une personne, un mot savant, un concept), assez recherchée pour qu'il ne la connaisse pas forcément, mais compréhensible en quelques minutes sans être spécialiste. Exemples du bon niveau : effet Dunning-Kruger, paradoxe de Fermi, loi de Goodhart, effet Streisand, syndrome de Stendhal, sophisme de l'homme de paille, effet Mpemba, bataille de Fontenoy, sérendipité, rasoir d'Ockham. Trop banal, à éviter : un objet, un aliment, un animal ou un mot courant tout seul (la pomme de terre, le chat, la pluie, le pain). Trop poussé, à éviter : jargon de spécialiste, formule mathématique, notion de recherche pointue. La notion doit avoir un article sur Wikipédia en français. Réponds uniquement par le nom de la notion, sans phrase, sans guillemets." },
      { role: "user", content: `Thème du jour : ${theme}.\nDéjà proposés, à éviter : ${[...passes, ...mes].slice(0, 80).join(", ") || "aucun"}.\nGraine : ${Math.random().toString(36).slice(2, 8)}` }], max_tokens: 30, chat_template_kwargs: { enable_thinking: false } });
    mot = String(r?.response || r?.choices?.[0]?.message?.content || "").split("\n")[0].replace(/^["«\s]+|["»\s.]+$/g, "").slice(0, 80);
  } catch {}
  if (!mot) return;
  const f = await ecrireFicheMemo(env, mot).catch(() => null);
  if (!f) return;
  const r = await env.DB.prepare("INSERT OR IGNORE INTO memo_jour (date, json, ferme) VALUES (?, ?, 0)").bind(date, JSON.stringify({ ...f, theme })).run();
  if (r.meta?.changes) await rangerQuotidienne(env, date, { ...f, theme }, null);
}
// chaque fiche du jour est aussi rangée dans le dossier « Fiche quotidienne » de MEMO-SYNTH
async function rangerQuotidienne(env, date, f, idFiche) {
  if (idFiche) {
    const r = await env.DB.prepare("SELECT json FROM memo_fiches WHERE id = ?").bind(idFiche).first();
    if (r) { const o = JSON.parse(r.json || "{}"); if (o.dossier !== "quotidienne") await env.DB.prepare("UPDATE memo_fiches SET json = ? WHERE id = ?").bind(JSON.stringify({ ...o, dossier: "quotidienne", jour: date }), idFiche).run(); return idFiche; }
  }
  const nid = nouvelId(), t = Date.parse(date + "T08:00:00+01:00") || Date.now(), fiche = ficheMemo({ ...f, dossier: "quotidienne", jour: date });
  await env.DB.prepare("INSERT INTO memo_fiches (id, mot, json, cree, maj) VALUES (?, ?, ?, ?, ?)").bind(nid, fiche.mot || fiche.titre, JSON.stringify(fiche), t, t).run();
  await env.DB.prepare("UPDATE memo_jour SET fiche = ? WHERE date = ?").bind(nid, date).run();
  return nid;
}
// les fiches du jour d'avant ce changement sont rangées une fois dans le dossier
let quotidiennesRangees = false;
async function rangerAnciennesQuotidiennes(env) {
  if (quotidiennesRangees) return;
  const l = (await env.DB.prepare("SELECT date, json, fiche FROM memo_jour ORDER BY date").all()).results;
  for (const r of l) { try { await rangerQuotidienne(env, r.date, JSON.parse(r.json), r.fiche); } catch {} }
  quotidiennesRangees = true;
}
async function memo(request, env, id, sous) {
  if (!env.DB) throw new Refus("Base de données non reliée", 500);
  await preparerMemo(env);
  const m = request.method;
  const ligne = (r) => ({ id: r.id, cree: r.cree, maj: r.maj, ...JSON.parse(r.json || "{}") });
  const enregistrer = async (f) => {
    const nid = nouvelId(), t = Date.now();
    await env.DB.prepare("INSERT INTO memo_fiches (id, mot, json, cree, maj) VALUES (?, ?, ?, ?, ?)").bind(nid, f.mot || f.titre, JSON.stringify(f), t, t).run();
    return { id: nid, cree: t, maj: t, ...f };
  };

  // mots du jour : celui d'aujourd'hui est écrit au premier passage, les anciens restent tant qu'ils ne sont pas fermés
  if (id === "jour") {
    if (m === "GET") {
      if (env.AI) { try { await motDuJour(env); } catch {} }
      try { await rangerAnciennesQuotidiennes(env); } catch {}
      // l'accueil ne montre que la dernière fiche du jour : elle remplace celle de la veille
      const l = (await env.DB.prepare("SELECT date, json, fiche, ferme FROM memo_jour ORDER BY date DESC LIMIT 1").all()).results.filter((r) => !r.ferme);
      return json({ jours: l.map((r) => ({ date: r.date, fiche: r.fiche, ...JSON.parse(r.json) })) });
    }
    if (m === "POST" && /^\d{4}-\d{2}-\d{2}$/.test(sous || "")) {
      const c = await lireCorps(request), r = await env.DB.prepare("SELECT json, fiche FROM memo_jour WHERE date = ?").bind(sous).first();
      if (!r) throw new Refus("Mot du jour introuvable", 404);
      if (c.action === "garder") {
        if (r.fiche) return json({ ok: true, fiche: r.fiche });
        const nid = await rangerQuotidienne(env, sous, JSON.parse(r.json), null);
        return json({ ok: true, fiche: nid, enregistree: ligne(await env.DB.prepare("SELECT * FROM memo_fiches WHERE id = ?").bind(nid).first()) });
      }
      await env.DB.prepare("UPDATE memo_jour SET ferme = 1 WHERE date = ?").bind(sous).run();
      return json({ ok: true });
    }
    throw new Refus("Méthode non gérée", 405);
  }

  if (id === "chercher") {
    if (m !== "POST") throw new Refus("Méthode non gérée", 405);
    if (!env.AI) throw new Refus("L'IA gratuite n'est pas reliée à l'API", 503);
    const c = await lireCorps(request);
    const mots = [...new Set(String(c.mots || "").split(/[\n,;]+/).map((x) => x.trim().replace(/\s+/g, " ")).filter((x) => x.length > 1).map((x) => x.slice(0, 80)))].slice(0, 6);
    if (!mots.length) throw new Refus("Écris au moins un mot");
    const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM memo_fiches WHERE json NOT LIKE '%\"dossier\":\"quotidienne\"%'").first();
    if (n + mots.length > 500) throw new Refus("500 fiches maximum : fais un peu de tri");
    const res = await Promise.all(mots.map(async (mot) => { try { return { mot, fiche: await enregistrer(await ecrireFicheMemo(env, mot)) }; } catch (e) { return { mot, erreur: "Pas de fiche pour « " + mot + " » : réessaie." }; } }));
    return json({ resultats: res });
  }

  if (!id) {
    if (m === "GET") return json({ fiches: (await env.DB.prepare("SELECT * FROM memo_fiches ORDER BY maj DESC LIMIT 2000").all()).results.map(ligne) });
    throw new Refus("Méthode non gérée", 405);
  }
  const r = await env.DB.prepare("SELECT * FROM memo_fiches WHERE id = ?").bind(id).first();
  if (!r) throw new Refus("Fiche introuvable", 404);
  if (m === "GET") return json(ligne(r));
  if (m === "PUT") {
    const c = await lireCorps(request), f = ficheMemo({ ...JSON.parse(r.json || "{}"), ...c }), t = Date.now();
    await env.DB.prepare("UPDATE memo_fiches SET mot = ?, json = ?, maj = ? WHERE id = ?").bind(f.mot || f.titre, JSON.stringify(f), t, id).run();
    return json(ligne({ ...r, json: JSON.stringify(f), maj: t }));
  }
  if (m === "POST" && sous === "actualiser") {
    // relance la recherche web et réécrit la fiche (les notes sont gardées)
    const avant = JSON.parse(r.json || "{}"), f = await ecrireFicheMemo(env, avant.mot || r.mot), t = Date.now();
    f.notes = avant.notes || "";
    await env.DB.prepare("UPDATE memo_fiches SET json = ?, maj = ? WHERE id = ?").bind(JSON.stringify(f), t, id).run();
    return json(ligne({ ...r, json: JSON.stringify(f), maj: t }));
  }
  if (m === "DELETE") { await env.DB.prepare("DELETE FROM memo_fiches WHERE id = ?").bind(id).run(); return json({ ok: true }); }
  throw new Refus("Méthode non gérée", 405);
}

const veille = creerVeille({ json, Refus, lireCorps, court, nouvelId });

async function router(request, env, parts) {
  const [racine, idOutil, sous, idEntree] = parts;
  const m = request.method;

  if (racine === "moi" && m === "GET") return json({ ok: true, outils: await listeOutils(env), assistant: env.ANTHROPIC_API_KEY ? "claude" : env.AI ? "gratuit" : "" });
  if (racine === "assistant") { if (m !== "POST") throw new Refus("Méthode non gérée", 405); return assistant(request, env); }
  if (racine === "sauvegardes") return sauvegarde(request, env, idOutil);
  if (racine === "stats" && m === "GET") return lireStats(env, new URL(request.url));
  // Kickoff du midi : l'agent PC envoie l'état du match en cours (score, stats, derniers contacts, buts)
  if (racine === "kickoff" && idOutil === "direct" && m === "POST") {
    const t = await request.text();
    if (t.length > 120000 || !t.startsWith("{")) throw new Refus("Direct trop gros ou invalide", 400);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS kickoff_direct (id INTEGER PRIMARY KEY, json TEXT NOT NULL, maj INTEGER NOT NULL)").run();
    await env.DB.prepare("INSERT INTO kickoff_direct (id, json, maj) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json, maj = excluded.maj").bind(t, Date.now()).run();
    return json({ ok: true });
  }
  if (racine === "atelier") return atelier(request, env, idOutil);
  if (racine === "chronos") return chronos(request, env, idOutil, sous);
  if (racine === "idees") return idees(request, env, idOutil);
  if (racine === "memo") return memo(request, env, idOutil, sous);
  if (racine === "veille") return veille.route(request, env, parts);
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

/* =========================================================
   Relais des salles de jeu : un relais « façon MQTT » hébergé chez toi.
   Un objet durable par jeu ; chaque navigateur ouvre un WebSocket,
   s'abonne à des sujets (avec # et +), publie, garde des messages « retenus »
   et laisse un dernier message (« will ») qui part s'il se déconnecte.
   ========================================================= */
const sujetOk = (f, t) => {
  const a = f.split("/"), b = t.split("/");
  for (let i = 0; i < a.length; i++) { if (a[i] === "#") return true; if (i >= b.length) return false; if (a[i] !== "+" && a[i] !== b[i]) return false; }
  return a.length === b.length;
};
// Un sujet s'écrit « jeu/CODE/… » : le jeu et le code doivent être écrits en entier, sinon n'importe qui écouterait toutes les salles.
const salleDe = (t) => { const p = t.split("/"); return p.length >= 3 && p[0] && p[1] && !/[#+]/.test(p[0] + p[1]) ? p[0] + "/" + p[1] : ""; };
// Une connexion reste dans la première salle qu'elle utilise.
const dansSaSalle = (ws, a, t) => {
  const s = salleDe(t); if (!s) return false;
  if (!a.salle) { a.salle = s; ws.serializeAttachment(a); }
  return a.salle === s;
};
export class Relais {
  constructor(ctx) {
    this.ctx = ctx; this.ret = null;
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"o":"ping"}', '{"o":"pong"}')); } catch {}
  }
  async charger() {
    if (this.ret) return;
    const m = new Map(); for (const [k, v] of await this.ctx.storage.list({ prefix: "r:" })) m.set(k.slice(2), v);
    this.ret = m;
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket attendu", { status: 426 });
    if (this.ctx.getWebSockets().length > 400) return new Response("Salle pleine", { status: 503 });
    const paire = new WebSocketPair(), [client, serveur] = Object.values(paire);
    this.ctx.acceptWebSocket(serveur); serveur.serializeAttachment({ subs: [], will: null });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 86400e3);
    return new Response(null, { status: 101, webSocket: client });
  }
  diffuser(t, p, r) {
    const m = JSON.stringify({ t, p, r: r ? 1 : 0 });
    for (const ws of this.ctx.getWebSockets()) { let a; try { a = ws.deserializeAttachment(); } catch {} if (a && (a.subs || []).some((f) => sujetOk(f, t))) try { ws.send(m); } catch {} }
  }
  async publier(t, p, r) {
    if (r) {
      await this.charger();
      if (p === "") { this.ret.delete(t); await this.ctx.storage.delete("r:" + t); }
      else {
        const v = { p, ts: Date.now() }; this.ret.set(t, v); await this.ctx.storage.put("r:" + t, v);
        if (this.ret.size > 3000) { const vieux = [...this.ret].sort((x, y) => x[1].ts - y[1].ts).slice(0, 500); for (const [k] of vieux) { this.ret.delete(k); await this.ctx.storage.delete("r:" + k); } }
      }
    }
    this.diffuser(t, p, r);
  }
  async webSocketMessage(ws, brut) {
    if (typeof brut !== "string" || brut.length > 900000) return;
    let m; try { m = JSON.parse(brut); } catch { return; }
    const a = ws.deserializeAttachment() || { subs: [], will: null };
    if (m.o === "pub" && typeof m.t === "string" && m.t && m.t.length <= 200 && !/[#+]/.test(m.t) && dansSaSalle(ws, a, m.t)) await this.publier(m.t, typeof m.p === "string" ? m.p : "", !!m.r);
    else if (m.o === "sub" && typeof m.t === "string" && m.t.length <= 200 && dansSaSalle(ws, a, m.t)) {
      if (!a.subs.includes(m.t) && a.subs.length < 60) { a.subs.push(m.t); ws.serializeAttachment(a); }
      await this.charger();
      for (const [t, v] of this.ret) if (sujetOk(m.t, t)) try { ws.send(JSON.stringify({ t, p: v.p, r: 1 })); } catch {}
    }
    else if (m.o === "unsub") { a.subs = a.subs.filter((x) => x !== m.t); ws.serializeAttachment(a); }
    else if (m.o === "hello") { a.will = m.will && typeof m.will.t === "string" && m.will.t.length <= 200 && dansSaSalle(ws, a, m.will.t) ? { t: m.will.t, p: String(m.will.p ?? "").slice(0, 8000), r: !!m.will.r } : null; ws.serializeAttachment(a); }
    else if (m.o === "bye") { a.will = null; ws.serializeAttachment(a); }
  }
  async webSocketClose(ws) {
    let a; try { a = ws.deserializeAttachment(); } catch {}
    if (a && a.will) { const w = a.will; a.will = null; try { ws.serializeAttachment(a); } catch {} await this.publier(w.t, w.p, w.r); }
    try { ws.close(1000, "fin"); } catch {}
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() {
    await this.charger(); const limite = Date.now() - 3 * 86400e3;
    for (const [t, v] of this.ret) if (v.ts < limite) { this.ret.delete(t); await this.ctx.storage.delete("r:" + t); }
    if (this.ctx.getWebSockets().length || this.ret.size) await this.ctx.storage.setAlarm(Date.now() + 86400e3);
  }
}

export default {
  // Tâche planifiée (wrangler.jsonc) : la veille vidéo du matin
  async scheduled(evenement, env, ctx) { ctx.waitUntil(veille.quotidien(env)); },
  // Un seul endroit ajoute les en-têtes CORS, avec l'origine de cette demande-là
  async fetch(request, env) {
    const rep = await traiter(request, env);
    if (rep.status === 101) return rep; // WebSocket du relais : à rendre tel quel
    const sortie = new Response(rep.body, rep);
    for (const [k, v] of Object.entries(corsHeaders(origineDe(request)))) sortie.headers.set(k, v);
    return sortie;
  },
};

async function traiter(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204 });
    let parts;
    try { parts = new URL(request.url).pathname.split("/").filter(Boolean).map(decodeURIComponent); }
    catch { return erreur("Adresse mal formée", 400); }

    // Relais des salles de jeu (WebSocket) : un objet durable par jeu
    if (parts[0] === "public" && parts[1] === "relais" && parts[2]) {
      if (request.headers.get("Upgrade") !== "websocket") return erreur("WebSocket attendu", 426);
      if (!origineOk(origineDe(request))) return erreur("Origine refusée", 403);
      if (!env.RELAIS) return erreur("Relais indisponible", 503);
      const jeu = parts[2].replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "site";
      return env.RELAIS.get(env.RELAIS.idFromName(jeu)).fetch(request);
    }
    // Adresse publique pour vérifier que l'API répond
    if (!parts.length || parts[0] === "ping") {
      return json({ ok: true, message: "baptsrlbt-api en ligne", version: "34", cle: env.API_KEY ? "configurée" : "absente" });
    }

    try {
      // Compteur de parties : public (lu par la galaxie du site)
      if (parts[0] === "public") return await routesPubliques(request, env, parts);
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
}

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
  if (!env.AI) return json({ error: "Assistant pas encore activé", inactif: true }, 503);
  let derniere = null;
  for (const modele of MODELES_GRATUITS) {
    try {
      const r = await env.AI.run(modele, { messages: [{ role: "system", content: CONSIGNE }, ...messages], max_tokens: 1024 });
      const texte = typeof r?.response === "string" ? r.response : r?.choices?.[0]?.message?.content || "";
      if (texte) return json({ reponse: texte, moteur: "gratuit" });
    } catch (e) { derniere = e; }
  }
  const quota = /allocation|neuron|limit|429/i.test(String(derniere));
  return json({ error: quota ? "Le quota gratuit du jour est atteint. Il se recharge chaque nuit à 1 h." : "L'assistant gratuit ne répond pas, réessaie dans un instant.", detail: String(derniere || "") }, quota ? 429 : 502);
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
  if (!r.ok || !data) return json({ error: "Claude n'a pas répondu", detail: data?.error?.message || r.status }, 502);
  return json({ reponse: (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n"), moteur: "claude" });
}

function corsHeaders() {
  // Tout est protégé par la clé secrète : on peut accepter les appels de n'importe quelle page.
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
}

class Refus extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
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
async function sauvegarde(request, env, cle) {
  if (!/^[a-z0-9-]{1,40}$/.test(cle || "")) throw new Refus("Nom de sauvegarde invalide");
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS sauvegardes (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL, maj INTEGER NOT NULL)").run();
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

async function router(request, env, parts) {
  const [racine, idOutil, sous, idEntree] = parts;
  const m = request.method;

  if (racine === "moi" && m === "GET") return json({ ok: true, outils: await listeOutils(env), assistant: env.ANTHROPIC_API_KEY ? "claude" : env.AI ? "gratuit" : "" });
  if (racine === "assistant") { if (m !== "POST") throw new Refus("Méthode non gérée", 405); return assistant(request, env); }
  if (racine === "sauvegardes") return sauvegarde(request, env, idOutil);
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
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const parts = new URL(request.url).pathname.split("/").filter(Boolean).map(decodeURIComponent);

    // Seule adresse publique : pour vérifier que l'API répond
    if (!parts.length || parts[0] === "ping") {
      return json({ ok: true, message: "baptsrlbt-api en ligne", version: "6", cle: env.API_KEY ? "configurée" : "absente" });
    }

    // Tout le reste demande la clé secrète
    if (!isAuthorized(request, env)) {
      return json({ error: "Accès refusé" }, 401);
    }

    try {
      return await router(request, env, parts);
    } catch (err) {
      if (err instanceof Refus) return json({ error: err.message }, err.status);
      return json({ error: "Erreur serveur", detail: String(err) }, 500);
    }
  },
};

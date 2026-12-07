// baptsrlbt-api : l'API privée de baptsrlbt.fr (Mon espace et futurs outils).
// Déployée automatiquement par Cloudflare à chaque modification de ce dossier sur GitHub.
// Besoins côté Cloudflare :
//   - un secret API_KEY (Paramètres > Variables et secrets, type "Secret")
//   - la base D1 liée sous le nom DB (voir wrangler.jsonc)

// Outils privés : une ligne par outil, son adresse (= nom de la table D1) et ses champs.
// Vide pour l'instant : on y ajoutera les prochains outils.
// Exemple : notes: ["titre", "texte"]  ->  GET/POST /notes, DELETE /notes/12
const APPS = {};

function corsHeaders() {
  // Tout est protégé par la clé secrète : on peut accepter les appels de n'importe quelle page.
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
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

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const [app, id] = url.pathname.split("/").filter(Boolean);

    // Seule adresse publique : pour vérifier que l'API répond
    if (!app || app === "ping") {
      return json({ ok: true, message: "baptsrlbt-api en ligne", version: "2", cle: env.API_KEY ? "configurée" : "absente" });
    }

    // Tout le reste demande la clé secrète
    if (!isAuthorized(request, env)) {
      return json({ error: "Accès refusé" }, 401);
    }

    // GET /moi : vérifie la clé et liste les outils disponibles (utilisé par Mon espace)
    if (app === "moi") {
      return json({ ok: true, outils: Object.keys(APPS) });
    }

    const fields = APPS[app];
    if (!fields) return json({ error: "Outil inconnu" }, 404);

    try {
      // GET /outil : les 100 dernières entrées
      if (request.method === "GET" && !id) {
        const { results } = await env.DB.prepare(`SELECT * FROM ${app} ORDER BY date DESC LIMIT 100`).all();
        return json(results);
      }

      // POST /outil : ajoute une entrée (JSON avec les champs de l'outil)
      if (request.method === "POST" && !id) {
        const body = await request.json();
        const cols = fields.filter((f) => body[f] !== undefined);
        if (cols.length === 0) return json({ error: "Aucun champ valide" }, 400);
        const sql = `INSERT INTO ${app} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
        const res = await env.DB.prepare(sql).bind(...cols.map((c) => body[c])).run();
        return json({ ok: true, id: res.meta.last_row_id }, 201);
      }

      // DELETE /outil/12 : supprime l'entrée n°12
      if (request.method === "DELETE" && id) {
        await env.DB.prepare(`DELETE FROM ${app} WHERE id = ?`).bind(Number(id)).run();
        return json({ ok: true });
      }

      return json({ error: "Méthode non gérée" }, 405);
    } catch (err) {
      return json({ error: "Erreur serveur", detail: String(err) }, 500);
    }
  },
};

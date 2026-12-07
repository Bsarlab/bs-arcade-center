// baptsrlbt-api : une seule API pour le site et toutes les applis perso.
// Besoins côté Cloudflare :
//   - un secret API_KEY (Paramètres > Variables et secrets, type "Secret")
//   - une base D1 liée sous le nom DB (Paramètres > Liaisons > D1)

// Une ligne par appli : son adresse (= nom de la table) et ses champs.
// Pour ajouter une appli : une ligne ici + sa table dans schema.sql.
const APPS = {
  repas: ["nom", "calories", "moment"],
  sport: ["activite", "duree_min", "notes"],
};

function corsHeaders(request) {
  // Tout est protégé par la clé secrète : on peut accepter les appels de n'importe quelle page.
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function json(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(request) },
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

// Modèle utilisé par l'assistant (le moins cher). Remplaçable par "claude-sonnet-5-5".
const MODELE_ASSISTANT = "claude-haiku-5-5";

async function assistant(request, env) {
  if (!env.ANTHROPIC_API_KEY) {
    return json(request, { error: "Assistant pas encore activé", inactif: true }, 503);
  }
  let body;
  try { body = await request.json(); } catch { return json(request, { error: "JSON invalide" }, 400); }
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  if (!messages.length || messages[0].role !== "user") {
    return json(request, { error: "Conversation vide" }, 400);
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODELE_ASSISTANT,
      max_tokens: 1024,
      system: "Tu es l'assistant personnel de Baptiste dans son back-office (site baptsrlbt.fr, jeux faits maison, suivi des repas et du sport). Réponds en français, simplement et brièvement.",
      messages,
    }),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) {
    return json(request, { error: "Claude n'a pas répondu", detail: data && data.error ? data.error.message : r.status }, 502);
  }
  const texte = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  return json(request, { reponse: texte });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const [app, id] = url.pathname.split("/").filter(Boolean);

    // Seule adresse publique : pour vérifier que l'API répond
    if (!app || app === "ping") {
      return json(request, { ok: true, message: "baptsrlbt-api en ligne", version: "github-1", cle: env.API_KEY ? "configurée" : "absente" });
    }

    // Tout le reste demande la clé secrète
    if (!isAuthorized(request, env)) {
      return json(request, { error: "Accès refusé" }, 401);
    }

    // POST /assistant : discuter avec Claude (désactivé tant qu'il n'y a pas de secret ANTHROPIC_API_KEY)
    if (app === "assistant") {
      if (request.method !== "POST") return json(request, { error: "Méthode non gérée" }, 405);
      return assistant(request, env);
    }

    const fields = APPS[app];
    if (!fields) return json(request, { error: "Appli inconnue" }, 404);

    try {
      // GET /repas : les 100 dernières entrées
      if (request.method === "GET" && !id) {
        const { results } = await env.DB
          .prepare(`SELECT * FROM ${app} ORDER BY date DESC LIMIT 100`)
          .all();
        return json(request, results);
      }

      // POST /repas : ajoute une entrée (JSON avec les champs de l'appli)
      if (request.method === "POST" && !id) {
        const body = await request.json();
        const cols = fields.filter((f) => body[f] !== undefined);
        if (cols.length === 0) return json(request, { error: "Aucun champ valide" }, 400);
        const sql = `INSERT INTO ${app} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
        const res = await env.DB.prepare(sql).bind(...cols.map((c) => body[c])).run();
        return json(request, { ok: true, id: res.meta.last_row_id }, 201);
      }

      // DELETE /repas/12 : supprime l'entrée n°12
      if (request.method === "DELETE" && id) {
        await env.DB.prepare(`DELETE FROM ${app} WHERE id = ?`).bind(Number(id)).run();
        return json(request, { ok: true });
      }

      return json(request, { error: "Méthode non gérée" }, 405);
    } catch (err) {
      return json(request, { error: "Erreur serveur", detail: String(err) }, 500);
    }
  },
};

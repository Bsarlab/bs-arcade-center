# Instructions du Projet

## Stack technique
- **Hébergement / API** : Cloudflare Workers (`baptsrlbt-api`)
- **Dépôt Git** : GitHub

## Règles de collaboration (Gemini & Claude)
1. **Branches Git** : Ne jamais pousser directement sur `main` sans validation. Toujours créer une branche dédiée (ex: `feat/nom-de-la-tache`).
2. **Sécurité** : Ne jamais écrire de clés API, tokens ou secrets en dur dans le code.
3. **Code source** : Toujours modifier les fichiers sources d'origine (ex: `api/worker.js`) et ne jamais modifier un fichier déjà compilé dans l'éditeur en ligne Cloudflare.

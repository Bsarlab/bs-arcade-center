-- Tables de la base D1 de baptsrlbt-api (déjà créées).
-- Les outils se créent depuis Mon espace : pas besoin de nouvelle table par outil.

-- Un outil : son nom, son apparence et la liste de ses champs (en JSON)
CREATE TABLE IF NOT EXISTS outils (
  id TEXT PRIMARY KEY,
  nom TEXT NOT NULL,
  description TEXT,
  icone TEXT,
  couleur TEXT,
  champs TEXT NOT NULL,
  ordre INTEGER NOT NULL DEFAULT 0,
  cree TEXT NOT NULL DEFAULT (datetime('now')),
  maj TEXT
);

-- Les entrées de tous les outils (les valeurs des champs, en JSON)
CREATE TABLE IF NOT EXISTS entrees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  outil TEXT NOT NULL,
  donnees TEXT NOT NULL,
  date TEXT NOT NULL DEFAULT (datetime('now')),
  maj TEXT
);
CREATE INDEX IF NOT EXISTS idx_entrees_outil ON entrees(outil, date DESC);

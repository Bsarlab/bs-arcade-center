-- Tables de la base D1 de baptsrlbt-api (une table par appli)

CREATE TABLE IF NOT EXISTS repas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL DEFAULT (datetime('now')),
  nom TEXT NOT NULL,
  calories INTEGER,
  moment TEXT
);

CREATE TABLE IF NOT EXISTS sport (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL DEFAULT (datetime('now')),
  activite TEXT NOT NULL,
  duree_min INTEGER,
  notes TEXT
);

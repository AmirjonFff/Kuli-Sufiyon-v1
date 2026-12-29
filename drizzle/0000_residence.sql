CREATE TABLE settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE stock (unit TEXT NOT NULL, floor INTEGER NOT NULL, status TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (unit,floor));
--> statement-breakpoint
CREATE TABLE enquiries (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, unit TEXT NOT NULL, floor INTEGER, price INTEGER NOT NULL, upfront INTEGER NOT NULL, term INTEGER NOT NULL, lang TEXT NOT NULL, stage TEXT NOT NULL, note TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE reports (id TEXT PRIMARY KEY, month TEXT NOT NULL UNIQUE, ru TEXT NOT NULL, tg TEXT NOT NULL, kind TEXT NOT NULL, percent INTEGER, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE usage_limit (actor TEXT PRIMARY KEY, started INTEGER NOT NULL, hits INTEGER NOT NULL);

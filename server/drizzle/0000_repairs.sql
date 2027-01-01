CREATE TABLE repairs (id TEXT PRIMARY KEY NOT NULL, customer TEXT, shop TEXT, invite TEXT UNIQUE, revision INTEGER NOT NULL, updated INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX customer_jobs ON repairs(customer,updated);
--> statement-breakpoint
CREATE INDEX shop_jobs ON repairs(shop,updated);

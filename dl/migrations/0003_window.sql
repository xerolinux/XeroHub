-- Per-ISO limit window: n finished downloads of an edition since t; a new window starts once t is WINDOW seconds old.
-- The old lifetime counts are dropped, so every visitor starts fresh.
DROP TABLE links;
CREATE TABLE links (user TEXT NOT NULL, edition TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (user, edition));

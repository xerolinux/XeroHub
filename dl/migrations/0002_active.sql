-- Downloads in flight, so one visitor can't start unlimited copies at once; rows clear when a stream ends.
CREATE TABLE active (id TEXT PRIMARY KEY, user TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX active_user ON active (user);

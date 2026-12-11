-- Career HQ W1 schema. Work data only. Applied migrations are immutable.

CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  ts TEXT NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('networking', 'recruiter', 'interview_practice', 'project', 'course', 'note')),
  value REAL,
  unit TEXT CHECK (unit IS NULL OR unit IN ('min', 'count')),
  text TEXT,
  tags TEXT,
  source TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX entries_day ON entries (day);

CREATE TABLE jobs (
  job_id TEXT PRIMARY KEY,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT,
  score REAL,
  verdict TEXT,
  status TEXT NOT NULL CHECK (status IN ('new', 'should_apply', 'should_not_apply', 'applied', 'interview', 'offer', 'rejected')),
  screen_verdict TEXT,
  screen_score REAL,
  screen_ats REAL,
  url TEXT,
  tailored_pdf TEXT,
  assessed_on TEXT,
  applied_at TEXT,
  interview_at TEXT,
  follow_up_on TEXT,
  channel TEXT,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX jobs_status ON jobs (status);

CREATE TABLE job_events (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs (job_id),
  from_status TEXT,
  to_status TEXT NOT NULL,
  at TEXT NOT NULL,
  day TEXT NOT NULL,
  source TEXT NOT NULL
);
CREATE INDEX job_events_status_day ON job_events (to_status, day);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL,
  weeks TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL CHECK (stage IN ('planned', 'active', 'shipped')),
  repo TEXT,
  shipped_at TEXT
);

CREATE TABLE milestones (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  label TEXT NOT NULL,
  criteria TEXT NOT NULL DEFAULT '',
  UNIQUE (date, label)
);

CREATE TABLE weekly_targets (
  week_start TEXT NOT NULL,
  metric TEXT NOT NULL CHECK (metric IN ('applications', 'networking', 'recruiter', 'interview_practice')),
  target REAL NOT NULL,
  PRIMARY KEY (week_start, metric)
);

CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('weekly', 'monthly')),
  fields TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (day, kind)
);

CREATE TABLE sync_runs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  ok INTEGER NOT NULL,
  rows INTEGER NOT NULL,
  error TEXT,
  raw TEXT,
  at TEXT NOT NULL
);
CREATE INDEX sync_runs_at ON sync_runs (at);

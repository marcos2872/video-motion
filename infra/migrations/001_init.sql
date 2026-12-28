-- Migration inicial (Fase 5): espelho opcional em PostgreSQL dos dados que o
-- MVP da Fase 0-5 mantém em arquivos JSON/JSONL. O backend de arquivos continua
-- sendo o modo padrão executável offline; este schema documenta o contrato para
-- deployments com Postgres/MinIO (docker-compose em infra/compose/).

CREATE TABLE IF NOT EXISTS projects (
  project_id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'pt-BR',
  target_duration_seconds NUMERIC NOT NULL,
  state TEXT NOT NULL,
  project_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_tasks (
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  task_name TEXT NOT NULL,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT,
  input_hash TEXT,
  duration_ms BIGINT,
  error JSONB,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  PRIMARY KEY (project_id, task_name)
);

CREATE TABLE IF NOT EXISTS project_events (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL DEFAULT now(),
  level TEXT NOT NULL,
  event TEXT NOT NULL,
  message TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS assets (
  asset_id TEXT PRIMARY KEY,
  lineage TEXT NOT NULL,
  asset_type TEXT NOT NULL,
  status TEXT NOT NULL,
  license JSONB NOT NULL,
  parameters_hash TEXT NOT NULL,
  hash TEXT,
  metadata JSONB NOT NULL,
  source_project TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS approvals (
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  step TEXT NOT NULL,
  approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  note TEXT,
  PRIMARY KEY (project_id, step)
);

CREATE TABLE IF NOT EXISTS cost_ledger (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  category TEXT NOT NULL,
  provider TEXT,
  units NUMERIC,
  unit TEXT,
  cost NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'BRL',
  meta JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS quality_reports (
  project_id TEXT PRIMARY KEY REFERENCES projects(project_id) ON DELETE CASCADE,
  passed BOOLEAN NOT NULL,
  score NUMERIC NOT NULL,
  report JSONB NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

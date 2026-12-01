import pg from 'pg';

const { Pool } = pg;

const SCHEMA_STATEMENTS = [
  `create extension if not exists pgcrypto`,
  `create table if not exists public.profiles (
    id uuid primary key default gen_random_uuid(),
    name text not null default '',
    email text not null unique,
    password_hash text,
    avatar_url text not null default '',
    year_of_study text,
    current_semester text,
    reset_code_hash text,
    reset_code_expires_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `alter table public.profiles add column if not exists password_hash text`,
  `alter table public.profiles add column if not exists avatar_url text not null default ''`,
  `alter table public.profiles add column if not exists reset_code_hash text`,
  `alter table public.profiles add column if not exists reset_code_expires_at timestamptz`,
  `create table if not exists public.courses (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    title text not null,
    lecturers text,
    semester text,
    year_of_study text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists public.assignments (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    course_id uuid not null references public.courses(id) on delete cascade,
    title text not null,
    due_at timestamptz not null,
    completed boolean not null default false,
    completed_at timestamptz,
    priority text check (priority in ('high', 'medium', 'low')),
    description text not null default '' check (char_length(description) <= 500),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists courses_user_id_idx on public.courses (user_id)`,
  `create index if not exists assignments_user_id_idx on public.assignments (user_id)`,
  `create index if not exists assignments_course_id_idx on public.assignments (course_id)`,
  `create index if not exists assignments_due_at_idx on public.assignments (due_at)`
];

export function getDatabaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function shouldUseSsl(connectionString) {
  if (!connectionString) return false;
  if (
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable')
  ) {
    return false;
  }
  return true;
}

export function getPool() {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    const err = new Error('DATABASE_URL environment variable is not configured.');
    err.statusCode = 503;
    err.code = 'DB_UNCONFIGURED';
    throw err;
  }

  if (!globalThis.__ontimelyPgPool) {
    globalThis.__ontimelyPgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: shouldUseSsl(connectionString)
        ? { rejectUnauthorized: false }
        : false
    });
  }

  return globalThis.__ontimelyPgPool;
}

export async function ensureSchema() {
  if (!globalThis.__ontimelySchemaPromise) {
    globalThis.__ontimelySchemaPromise = (async () => {
      const pool = getPool();
      for (const sql of SCHEMA_STATEMENTS) {
        await pool.query(sql);
      }
    })().catch((err) => {
      globalThis.__ontimelySchemaPromise = null;
      throw err;
    });
  }

  return globalThis.__ontimelySchemaPromise;
}

export async function query(text, params = []) {
  await ensureSchema();
  return getPool().query(text, params);
}

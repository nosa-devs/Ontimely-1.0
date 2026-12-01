-- Ontimely Portable PostgreSQL Schema
-- Compatible with Neon, Render, Railway, RDS, or local PostgreSQL.

create extension if not exists pgcrypto;

-- 1. Create tables
create table if not exists public.profiles (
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
);

-- Safe migrations if profiles was already created without auth/avatar columns
alter table public.profiles add column if not exists password_hash text;
alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.profiles add column if not exists reset_code_hash text;
alter table public.profiles add column if not exists reset_code_expires_at timestamptz;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  lecturers text,
  semester text,
  year_of_study text,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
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
);

-- 2. Indexes for fast user and course lookups
create index if not exists courses_user_id_idx on public.courses (user_id);
create index if not exists assignments_user_id_idx on public.assignments (user_id);
create index if not exists assignments_course_id_idx on public.assignments (course_id);
create index if not exists assignments_due_at_idx on public.assignments (due_at);

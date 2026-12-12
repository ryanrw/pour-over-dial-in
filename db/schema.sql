-- Run with `npm run db:migrate`. Every statement is idempotent.

create table if not exists users (
  id text primary key,
  google_sub text not null unique,
  email text not null,
  name text not null default '',
  picture text not null default '',
  created_at timestamptz not null default now()
);

-- A coffee being dialed in (`Session` in the client). The record itself is
-- stored as JSON so new client fields don't need a migration.
create table if not exists coffees (
  user_id text not null references users (id) on delete cascade,
  id text not null,
  data jsonb not null,
  -- client clock, ms; the newer write wins
  updated_at bigint not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table if not exists drips (
  user_id text not null references users (id) on delete cascade,
  id text not null,
  coffee_id text not null,
  data jsonb not null,
  updated_at bigint not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create index if not exists drips_coffee on drips (user_id, coffee_id);

-- Bag photos uploaded to Vercel Blob at photos/<user_id>/<id>.jpg
create table if not exists photos (
  user_id text not null references users (id) on delete cascade,
  id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 0001: contact messages and the repos cache (decisions/0014).
-- Applied once by src/db/migrate.ts. Never edit after it has run anywhere: add a new file instead.

-- Field limits are enforced by the api (shared/contact.ts); the database only refuses empty values,
-- so the limits live in one place.
create table contact_messages (
  id          uuid primary key,
  received_at timestamptz not null,
  name        text not null check (name <> ''),
  email       text not null check (email <> ''),
  message     text not null check (message <> '')
);

create index contact_messages_received_at_idx on contact_messages (received_at desc);

-- One row: the last good GitHub data, so a restart can serve it without calling GitHub.
-- config_key identifies the featured-repo list it was fetched for; a row for another list is ignored.
create table repos_cache (
  id         boolean primary key default true check (id),
  config_key text not null,
  repos      jsonb not null,
  fetched_at timestamptz not null
);

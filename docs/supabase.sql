-- Pinwall shared data. Create a free Supabase project, run this in the SQL editor,
-- then set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.
create table spots (
  id text primary key,
  name text not null,
  type text not null,
  lat double precision not null,
  lng double precision not null,
  address text,
  status text not null default 'unknown',
  rules jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create table checks (
  id bigint generated always as identity primary key,
  spot_id text not null,
  result text not null check (result in ('there','full','gone')),
  created_at timestamptz default now()
);
create table rule_reports (
  id bigint generated always as identity primary key,
  spot_id text not null,
  status text not null,
  rules jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
alter table spots enable row level security;
alter table checks enable row level security;
alter table rule_reports enable row level security;
create policy "read spots" on spots for select using (true);
create policy "add spots" on spots for insert with check (true);
create policy "read checks" on checks for select using (true);
create policy "add checks" on checks for insert with check (true);
create policy "add rule reports" on rule_reports for insert with check (true);

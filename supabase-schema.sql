-- 在 Supabase SQL Editor 中运行这段 SQL

-- 服务商表
create table if not exists api_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_url text not null,
  api_key text not null,
  provider_type text not null default 'custom',
  created_at timestamptz default now()
);

-- 余额记录表
create table if not exists balance_records (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references api_providers(id) on delete cascade,
  balance_usd numeric,
  balance_raw text,
  checked_at timestamptz default now()
);

-- 用量记录表
create table if not exists usage_records (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references api_providers(id) on delete cascade,
  model text not null,
  prompt_tokens integer default 0,
  completion_tokens integer default 0,
  total_tokens integer default 0,
  cost_usd numeric,
  recorded_at timestamptz default now()
);

-- 开启 RLS（行级安全）
alter table api_providers enable row level security;
alter table balance_records enable row level security;
alter table usage_records enable row level security;

-- 允许匿名用户读写（个人工具，不需要登录）
create policy "allow all" on api_providers for all using (true) with check (true);
create policy "allow all" on balance_records for all using (true) with check (true);
create policy "allow all" on usage_records for all using (true) with check (true);

-- Table pour stocker les digests mensuels générés
create table public.ai_digests (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  month text not null, -- format 'YYYY-MM'
  data jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.ai_digests enable row level security;
create policy "Users can crud own ai_digests" on public.ai_digests for all using (auth.uid() = user_id);
create unique index ai_digests_user_month_idx on public.ai_digests(user_id, month);

-- Table pour stocker les scores de risque clients
create table public.client_risk_scores (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  client_id uuid references public.clients on delete cascade not null,
  score integer not null check (score between 1 and 5),
  label text not null,
  explanation text,
  color text not null,
  computed_at timestamptz not null default now()
);

alter table public.client_risk_scores enable row level security;
create policy "Users can crud own risk scores" on public.client_risk_scores for all using (auth.uid() = user_id);
create unique index client_risk_user_client_idx on public.client_risk_scores(user_id, client_id);

-- Compteur de relances par facture
alter table public.documents add column if not exists reminder_count integer not null default 0;
alter table public.documents add column if not exists last_reminder_at timestamptz default null;

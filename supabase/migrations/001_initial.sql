-- Enable RLS
alter table auth.users enable row level security;

-- ============================================================
-- PROFILES (infos légales du freelance)
-- ============================================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null default '',
  siret text not null default '',
  address text not null default '',
  city text not null default '',
  postal_code text not null default '',
  email text not null default '',
  phone text default '',
  tva_number text default null,
  tva_applicable boolean not null default false,
  tva_rate numeric(5,2) not null default 20.00,
  iban text default null,
  payment_terms integer not null default 30,
  late_payment_rate numeric(5,2) not null default 3.00,
  recovery_fee numeric(10,2) not null default 40.00,
  invoice_prefix text not null default 'FAC',
  quote_prefix text not null default 'DEV',
  invoice_counter integer not null default 0,
  quote_counter integer not null default 0,
  logo_url text default null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- CLIENTS
-- ============================================================
create table public.clients (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  siret text default null,
  address text default null,
  city text default null,
  postal_code text default null,
  email text default null,
  phone text default null,
  contact_name text default null,
  notes text default null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients enable row level security;
create policy "Users can crud own clients" on public.clients for all using (auth.uid() = user_id);
create index clients_user_id_idx on public.clients(user_id);

-- ============================================================
-- DOCUMENTS (factures + devis)
-- ============================================================
create table public.documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  client_id uuid references public.clients on delete set null,
  type text not null check (type in ('invoice', 'quote')),
  number text not null,
  status text not null default 'draft',
  issue_date date not null default current_date,
  due_date date default null,
  service_date date default null,
  subject text default null,
  notes text default null,
  payment_conditions text default null,
  tva_applicable boolean not null default false,
  discount_percent numeric(5,2) not null default 0,
  total_ht numeric(12,2) not null default 0,
  total_tva numeric(12,2) not null default 0,
  total_ttc numeric(12,2) not null default 0,
  pdf_url text default null,
  converted_to_invoice_id uuid references public.documents(id) default null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.documents enable row level security;
create policy "Users can crud own documents" on public.documents for all using (auth.uid() = user_id);
create index documents_user_id_idx on public.documents(user_id);
create index documents_type_idx on public.documents(type);
create index documents_status_idx on public.documents(status);

-- ============================================================
-- LINE ITEMS (lignes de prestation)
-- ============================================================
create table public.line_items (
  id uuid default gen_random_uuid() primary key,
  document_id uuid references public.documents on delete cascade not null,
  description text not null,
  quantity numeric(10,2) not null default 1,
  unit text not null default 'prestation',
  unit_price numeric(12,2) not null default 0,
  tva_rate numeric(5,2) not null default 20.00,
  total_ht numeric(12,2) generated always as (round(quantity * unit_price, 2)) stored,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.line_items enable row level security;
create policy "Users can crud own line_items" on public.line_items
  for all using (
    exists (
      select 1 from public.documents d
      where d.id = line_items.document_id and d.user_id = auth.uid()
    )
  );
create index line_items_document_id_idx on public.line_items(document_id);

-- ============================================================
-- STORAGE bucket pour PDFs et logos
-- ============================================================
insert into storage.buckets (id, name, public) values ('documents', 'documents', false);
insert into storage.buckets (id, name, public) values ('logos', 'logos', true);

create policy "Users can upload own documents" on storage.objects
  for insert with check (bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can read own documents" on storage.objects
  for select using (bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users can upload logos" on storage.objects
  for insert with check (bucket_id = 'logos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Logos are public" on storage.objects
  for select using (bucket_id = 'logos');

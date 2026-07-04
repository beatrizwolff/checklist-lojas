-- =====================================================================
-- CYCLONE CHECKLIST APP - SCHEMA COMPLETO DO BANCO DE DADOS
-- Execute este arquivo inteiro no SQL Editor do Supabase (Dashboard > SQL Editor > New query)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. PROFILES (perfis de usuário - estende auth.users do Supabase)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null check (role in ('admin', 'supervisor')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. STORES (lojas)
-- ---------------------------------------------------------------------
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  city text,
  supervisor_id uuid references public.profiles(id) on delete set null,
  alert_email text, -- e-mail que recebe os alertas de pendência (editável pelo admin)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. CHECKLIST TEMPLATE (mutável pelo admin)
-- ---------------------------------------------------------------------
create table if not exists public.checklist_sections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.checklist_sections(id) on delete cascade,
  question text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. VISITS (visitas realizadas pelos supervisores)
-- ---------------------------------------------------------------------
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  supervisor_id uuid not null references public.profiles(id) on delete cascade,
  visit_date timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

-- Respostas de cada visita (histórico completo, imutável)
create table if not exists public.visit_answers (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits(id) on delete cascade,
  checklist_item_id uuid not null references public.checklist_items(id) on delete cascade,
  status text not null check (status in ('ok', 'not_ok')),
  observation text,
  photo_url text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. PENDÊNCIAS (estado atual por loja+item — o que fica "aberto" até resolver)
-- Cada vez que um item é respondido numa visita, este registro é atualizado (upsert).
-- Enquanto status = 'not_ok', o item aparece na página de Pendentes.
-- ---------------------------------------------------------------------
create table if not exists public.store_item_status (
  store_id uuid not null references public.stores(id) on delete cascade,
  checklist_item_id uuid not null references public.checklist_items(id) on delete cascade,
  status text not null check (status in ('ok', 'not_ok')),
  observation text,
  photo_url text,
  last_visit_id uuid references public.visits(id) on delete set null,
  first_flagged_at timestamptz, -- quando ficou NÃO OK pela primeira vez (para contar os 4 dias)
  updated_at timestamptz not null default now(),
  primary key (store_id, checklist_item_id)
);

-- ---------------------------------------------------------------------
-- 6. EMAIL LOGS (controle de envio a cada 4 dias)
-- ---------------------------------------------------------------------
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  sent_to text not null,
  pending_count int not null,
  sent_at timestamptz not null default now()
);

-- =====================================================================
-- ÍNDICES
-- =====================================================================
create index if not exists idx_stores_supervisor on public.stores(supervisor_id);
create index if not exists idx_visits_store on public.visits(store_id);
create index if not exists idx_visits_supervisor on public.visits(supervisor_id);
create index if not exists idx_visit_answers_visit on public.visit_answers(visit_id);
create index if not exists idx_store_item_status_status on public.store_item_status(status);
create index if not exists idx_checklist_items_section on public.checklist_items(section_id);

-- =====================================================================
-- FUNÇÃO: manter store_item_status sempre atualizado a cada resposta
-- =====================================================================
create or replace function public.upsert_store_item_status()
returns trigger as $$
declare
  v_store_id uuid;
begin
  select store_id into v_store_id from public.visits where id = new.visit_id;

  insert into public.store_item_status (
    store_id, checklist_item_id, status, observation, photo_url,
    last_visit_id, first_flagged_at, updated_at
  )
  values (
    v_store_id, new.checklist_item_id, new.status, new.observation, new.photo_url,
    new.visit_id,
    case when new.status = 'not_ok' then now() else null end,
    now()
  )
  on conflict (store_id, checklist_item_id) do update set
    status = excluded.status,
    observation = excluded.observation,
    photo_url = excluded.photo_url,
    last_visit_id = excluded.last_visit_id,
    -- só reseta a data de "primeira vez que ficou ruim" quando volta a ficar ok, ou define na primeira vez que fica not_ok
    first_flagged_at = case
      when excluded.status = 'not_ok' and public.store_item_status.status = 'ok' then now()
      when excluded.status = 'not_ok' and public.store_item_status.status = 'not_ok' then public.store_item_status.first_flagged_at
      else null
    end,
    updated_at = now();

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_upsert_store_item_status on public.visit_answers;
create trigger trg_upsert_store_item_status
after insert on public.visit_answers
for each row execute function public.upsert_store_item_status();

-- =====================================================================
-- FUNÇÃO: criar profile automaticamente quando um usuário é criado no auth
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.email),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'supervisor')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.checklist_sections enable row level security;
alter table public.checklist_items enable row level security;
alter table public.visits enable row level security;
alter table public.visit_answers enable row level security;
alter table public.store_item_status enable row level security;
alter table public.email_logs enable row level security;

-- Helper: função para saber se o usuário logado é admin
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- PROFILES: cada um vê o próprio perfil; admin vê todos
create policy "profiles_select" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid() or public.is_admin());
create policy "profiles_admin_insert" on public.profiles for insert
  with check (public.is_admin() or id = auth.uid());

-- STORES: admin vê/edita tudo; supervisor só vê as lojas dele
create policy "stores_select" on public.stores for select
  using (public.is_admin() or supervisor_id = auth.uid());
create policy "stores_admin_all" on public.stores for all
  using (public.is_admin()) with check (public.is_admin());

-- CHECKLIST (sections/items): todos autenticados podem ler; só admin edita
create policy "sections_select" on public.checklist_sections for select
  using (auth.uid() is not null);
create policy "sections_admin_write" on public.checklist_sections for all
  using (public.is_admin()) with check (public.is_admin());

create policy "items_select" on public.checklist_items for select
  using (auth.uid() is not null);
create policy "items_admin_write" on public.checklist_items for all
  using (public.is_admin()) with check (public.is_admin());

-- VISITS: admin vê tudo; supervisor vê/cria só as suas, de lojas dele
create policy "visits_select" on public.visits for select
  using (public.is_admin() or supervisor_id = auth.uid());
create policy "visits_insert" on public.visits for insert
  with check (
    public.is_admin() or (
      supervisor_id = auth.uid()
      and exists (select 1 from public.stores s where s.id = store_id and s.supervisor_id = auth.uid())
    )
  );

-- VISIT_ANSWERS: segue a visita
create policy "visit_answers_select" on public.visit_answers for select
  using (
    public.is_admin() or exists (
      select 1 from public.visits v where v.id = visit_id and v.supervisor_id = auth.uid()
    )
  );
create policy "visit_answers_insert" on public.visit_answers for insert
  with check (
    public.is_admin() or exists (
      select 1 from public.visits v where v.id = visit_id and v.supervisor_id = auth.uid()
    )
  );

-- STORE_ITEM_STATUS: admin vê tudo; supervisor vê das lojas dele
create policy "status_select" on public.store_item_status for select
  using (
    public.is_admin() or exists (
      select 1 from public.stores s where s.id = store_id and s.supervisor_id = auth.uid()
    )
  );

-- EMAIL_LOGS: só admin
create policy "email_logs_admin" on public.email_logs for all
  using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- SEED: checklist inicial da Cyclone (baseado no que foi passado)
-- Pode ser editado depois pelo admin dentro do app.
-- =====================================================================
do $$
declare
  sec_id uuid;
begin
  -- Arrumação vitrine
  insert into public.checklist_sections (name, sort_order) values ('Arrumação vitrine', 1) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Tudo com preço?', 1),
    (sec_id, 'Lançamentos bem expostos?', 2),
    (sec_id, 'Promoções? Com preços corretos?', 3),
    (sec_id, 'Todos os banners?', 4),
    (sec_id, 'Vidros limpos?', 5),
    (sec_id, 'Peças sem poeira?', 6),
    (sec_id, 'Iluminação perfeita?', 7);

  -- Dentro da loja
  insert into public.checklist_sections (name, sort_order) values ('Dentro da loja', 2) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Degradê nas araras?', 1),
    (sec_id, 'Lançamentos e promoções bem divulgados?', 2),
    (sec_id, 'Setorização (infantil, masculino, feminino, calçado)?', 3),
    (sec_id, 'Vendedor da vez na porta chamando cliente?', 4),
    (sec_id, 'Estoque organizado?', 5),
    (sec_id, 'Escadas sem produtos?', 6);

  -- Vantagens clientes
  insert into public.checklist_sections (name, sort_order) values ('Vantagens clientes', 3) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Quantos cartões Cyclone foram feitos?', 1),
    (sec_id, 'Estão oferecendo o cashback?', 2);

  -- Vendedores
  insert into public.checklist_sections (name, sort_order) values ('Vendedores', 4) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Meninas com batom?', 1),
    (sec_id, 'Sem piercing no nariz?', 2),
    (sec_id, 'Crachá em todos? Limpo? Nome escrito pela impressora e não manuscrito?', 3),
    (sec_id, 'Vendedores bem apresentados e com boa energia?', 4),
    (sec_id, 'Roupa dos vendedores limpa? Sapato em bom estado?', 5);

  -- Fluxograma
  insert into public.checklist_sections (name, sort_order) values ('Fluxograma', 5) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Fazendo corretamente?', 1),
    (sec_id, 'Sequência de horário?', 2),
    (sec_id, 'Comentários preenchidos?', 3),
    (sec_id, 'Anotando atendimentos sem venda?', 4);

  -- Caixa
  insert into public.checklist_sections (name, sort_order) values ('Caixa', 6) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Organizado?', 1),
    (sec_id, 'Fundo de caixa está correto?', 2);

  -- Manutenção
  insert into public.checklist_sections (name, sort_order) values ('Manutenção', 7) returning id into sec_id;
  insert into public.checklist_items (section_id, question, sort_order) values
    (sec_id, 'Alguma luz queimada?', 1),
    (sec_id, 'Móveis descascados?', 2),
    (sec_id, 'Piso e parede em bom estado?', 3),
    (sec_id, 'Cabines limpas?', 4),
    (sec_id, 'Ar condicionado funcionando?', 5);
end $$;

-- =====================================================================
-- STORAGE: bucket para fotos das pendências
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('checklist-photos', 'checklist-photos', true)
on conflict (id) do nothing;

create policy "checklist_photos_read" on storage.objects for select
  using (bucket_id = 'checklist-photos');
create policy "checklist_photos_insert" on storage.objects for insert
  with check (bucket_id = 'checklist-photos' and auth.uid() is not null);

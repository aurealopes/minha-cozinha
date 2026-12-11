-- Despensa (PRD R05): o que a pessoa tem em casa, com estado "tenho" ou "acabou".
-- Só entra pelo botão "Confirmar" (regra 5). Fotos não são guardadas.

create table if not exists public.pantry_items (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Como a pessoa vê o item ("peito de frango").
  name text not null check (char_length(name) between 1 and 80),
  -- Nome normalizado (minúsculas, sem acento): evita "Tomate" e "tomate" duplicados.
  name_key text not null check (char_length(name_key) between 1 and 80),
  status text not null default 'tenho' check (status in ('tenho', 'acabou')),
  updated_at timestamptz not null default now(),
  constraint pantry_items_user_name_key unique (user_id, name_key)
);

create index if not exists pantry_items_user_status_idx on public.pantry_items (user_id, status, updated_at desc);

alter table public.pantry_items enable row level security;

create policy "despensa: ler a propria" on public.pantry_items for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "despensa: criar na propria" on public.pantry_items for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "despensa: editar a propria" on public.pantry_items for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "despensa: apagar da propria" on public.pantry_items for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on table public.pantry_items to authenticated;

-- Limite de 300 itens por pessoa (protege contra erro de leitura em massa).
create or replace function public.pantry_items_limit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.pantry_items where user_id = new.user_id) >= 300 then
    raise exception 'despensa cheia (300 itens)';
  end if;
  return new;
end;
$$;

drop trigger if exists pantry_items_limit on public.pantry_items;
create trigger pantry_items_limit before insert on public.pantry_items
  for each row execute function public.pantry_items_limit();

-- Métrica do PRD ("itens confirmados sem correção ÷ itens reconhecidos").
create table if not exists public.pantry_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('texto', 'foto')),
  recognized int not null check (recognized >= 0),
  confirmed int not null check (confirmed >= 0),
  edited int not null check (edited >= 0),
  created_at timestamptz not null default now()
);

alter table public.pantry_events enable row level security;
create policy "eventos despensa: ler os proprios" on public.pantry_events for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "eventos despensa: criar os proprios" on public.pantry_events for insert
  to authenticated with check ((select auth.uid()) = user_id);
grant select, insert on table public.pantry_events to authenticated;

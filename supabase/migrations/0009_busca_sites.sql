-- Busca em sites (fallback do agente, ADR 001 seção 4).
-- Registra cada busca para medir se o fallback ajuda. Sem dado de saúde
-- além da consulta, que é montada por regra e não identifica a pessoa.

create table if not exists public.site_search_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal text not null check (meal in ('cafe', 'almoco', 'jantar', 'lanche')),
  minutes int not null check (minutes between 1 and 240),
  query text not null check (char_length(query) <= 300),
  -- Links devolvidos pela busca e quantos tinham receita legível (JSON-LD).
  links int not null default 0 check (links between 0 and 20),
  readable int not null default 0 check (readable between 0 and 20),
  -- [{id, title, href}] das opções mostradas, na ordem.
  options jsonb not null default '[]'::jsonb,
  charged boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists site_search_events_user_idx on public.site_search_events (user_id, created_at desc);

alter table public.site_search_events enable row level security;

create policy "busca sites: ler as proprias" on public.site_search_events for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "busca sites: criar as proprias" on public.site_search_events for insert
  to authenticated with check ((select auth.uid()) = user_id);

grant select, insert on table public.site_search_events to authenticated;

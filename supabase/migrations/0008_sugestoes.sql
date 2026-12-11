-- Histórico do agente (PRD R06 e métrica "aceitação do agente").
-- Guarda o que foi mostrado e o que a pessoa escolheu. Sem dado de saúde.

create table if not exists public.suggestion_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal text not null check (meal in ('cafe', 'almoco', 'jantar', 'lanche')),
  minutes int not null check (minutes between 1 and 240),
  -- [{id, origin, title, reason}] das opções mostradas, na ordem.
  options jsonb not null default '[]'::jsonb,
  -- "ia" = Sonnet escolheu; "regra" = sem IA (falha ou recusa), as 3 melhores pela regra; "nenhuma" = nada seguro.
  mode text not null check (mode in ('ia', 'regra', 'nenhuma')),
  -- Posição escolhida (0, 1 ou 2). null = não escolheu.
  chosen int check (chosen is null or chosen between 0 and 2),
  created_at timestamptz not null default now()
);

create index if not exists suggestion_events_user_idx on public.suggestion_events (user_id, created_at desc);

alter table public.suggestion_events enable row level security;

create policy "sugestoes: ler as proprias" on public.suggestion_events for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "sugestoes: criar as proprias" on public.suggestion_events for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "sugestoes: marcar escolha nas proprias" on public.suggestion_events for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update (chosen) on table public.suggestion_events to authenticated;

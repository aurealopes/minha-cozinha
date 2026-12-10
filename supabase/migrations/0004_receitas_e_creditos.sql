-- Livro de receitas (R03/R04), créditos de IA (R09), eventos de importação
-- (métrica de sucesso da extração) e cache das legendas do Instagram.

-- 1. Receitas --------------------------------------------------------------

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origin text not null check (origin in ('site', 'instagram', 'texto', 'print')),
  source_url text check (source_url is null or char_length(source_url) <= 2000),
  source_name text check (source_name is null or char_length(source_name) <= 200),
  title text not null check (char_length(title) between 1 and 200),
  servings int check (servings is null or servings between 1 and 100),
  total_minutes int check (total_minutes is null or total_minutes between 1 and 1440),
  steps text[] not null default '{}' check (cardinality(steps) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recipes_user_created_idx on public.recipes (user_id, created_at desc);

-- O aviso de alergia NÃO é gravado: é calculado na leitura a partir dos
-- ingredientes e das restrições atuais (src/lib/allergy/check.ts).
create table if not exists public.recipe_ingredients (
  id bigint generated always as identity primary key,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position int not null check (position >= 0),
  raw_text text not null check (char_length(raw_text) between 1 and 300),
  name text not null check (char_length(name) between 1 and 120),
  quantity numeric check (quantity is null or quantity >= 0),
  unit text check (unit is null or char_length(unit) <= 40),
  -- Item do dicionário escolhido pela pessoa (reservado; vazio = só o nome conta).
  dictionary_id text
);

create index if not exists recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id, position);

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;

create policy "receitas: ler as proprias" on public.recipes for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "receitas: criar as proprias" on public.recipes for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "receitas: editar as proprias" on public.recipes for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "receitas: apagar as proprias" on public.recipes for delete
  to authenticated using ((select auth.uid()) = user_id);

create policy "ingredientes: ler os proprios" on public.recipe_ingredients for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "ingredientes: criar nos proprios" on public.recipe_ingredients for insert
  to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = (select auth.uid()))
  );
create policy "ingredientes: editar os proprios" on public.recipe_ingredients for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "ingredientes: apagar os proprios" on public.recipe_ingredients for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on table public.recipes to authenticated;
grant select, insert, update, delete on table public.recipe_ingredients to authenticated;

-- Salva receita + ingredientes numa transação só. security invoker: o RLS vale.
create or replace function public.save_recipe(p_recipe jsonb, p_ingredients jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.recipes (origin, source_url, source_name, title, servings, total_minutes, steps)
  values (
    p_recipe->>'origin',
    nullif(p_recipe->>'source_url', ''),
    nullif(p_recipe->>'source_name', ''),
    p_recipe->>'title',
    (p_recipe->>'servings')::int,
    (p_recipe->>'total_minutes')::int,
    coalesce(array(select jsonb_array_elements_text(p_recipe->'steps')), '{}')
  )
  returning id into v_id;

  insert into public.recipe_ingredients (recipe_id, position, raw_text, name, quantity, unit)
  select v_id, (i.ord - 1)::int, i.item->>'raw_text', i.item->>'name',
         (i.item->>'quantity')::numeric, nullif(i.item->>'unit', '')
  from jsonb_array_elements(p_ingredients) with ordinality as i(item, ord);

  return v_id;
end;
$$;

revoke all on function public.save_recipe(jsonb, jsonb) from public, anon;
grant execute on function public.save_recipe(jsonb, jsonb) to authenticated;

-- 2. Créditos de IA (R09) ----------------------------------------------------
-- 20 por pessoa por dia, zerando à meia-noite de Brasília.

create table if not exists public.ai_credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null check (action in ('importar', 'foto_despensa', 'sugestao', 'fallback_sites')),
  credits int not null check (credits between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists ai_credit_ledger_user_day_idx on public.ai_credit_ledger (user_id, created_at);

alter table public.ai_credit_ledger enable row level security;

-- A pessoa só lê. Gravar é só pela função abaixo (sem política de insert).
create policy "creditos: ler os proprios" on public.ai_credit_ledger for select
  to authenticated using ((select auth.uid()) = user_id);
grant select on table public.ai_credit_ledger to authenticated;

create or replace function public.credits_left()
returns int
language sql
stable
security invoker
set search_path = ''
as $$
  select greatest(0, 20 - coalesce(sum(credits), 0))::int
  from public.ai_credit_ledger
  where user_id = (select auth.uid())
    and created_at >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo');
$$;

-- Registra o gasto depois que a IA respondeu. security definer porque não há
-- política de insert; a função só grava para auth.uid() e com valores fixos.
create or replace function public.consume_credit(p_action text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_credits int;
begin
  if v_uid is null then
    raise exception 'não autenticado';
  end if;
  v_credits := case p_action
    when 'importar' then 1
    when 'foto_despensa' then 1
    when 'sugestao' then 1
    when 'fallback_sites' then 2
  end;
  if v_credits is null then
    raise exception 'ação desconhecida: %', p_action;
  end if;
  insert into public.ai_credit_ledger (user_id, action, credits) values (v_uid, p_action, v_credits);
  return public.credits_left();
end;
$$;

revoke all on function public.credits_left() from public, anon;
revoke all on function public.consume_credit(text) from public, anon;
grant execute on function public.credits_left() to authenticated;
grant execute on function public.consume_credit(text) to authenticated;

-- 3. Eventos de importação (taxa de sucesso da extração) ---------------------

create table if not exists public.import_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('site', 'instagram', 'texto', 'print')),
  outcome text not null check (char_length(outcome) <= 40),
  ms int,
  created_at timestamptz not null default now()
);

alter table public.import_events enable row level security;
create policy "eventos: ler os proprios" on public.import_events for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "eventos: criar os proprios" on public.import_events for insert
  to authenticated with check ((select auth.uid()) = user_id);
grant select, insert on table public.import_events to authenticated;

-- 4. Cache das legendas do Instagram -----------------------------------------
-- Dado público, compartilhado entre pessoas. Sem política: só o servidor
-- (chave secreta, papel service_role) lê e grava, para ninguém envenenar o cache.

create table if not exists public.instagram_cache (
  shortcode text primary key check (char_length(shortcode) <= 40),
  caption text not null,
  author text,
  fetched_at timestamptz not null default now()
);

alter table public.instagram_cache enable row level security;
grant select, insert, update on table public.instagram_cache to service_role;

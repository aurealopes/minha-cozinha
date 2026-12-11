-- Catálogo base (PRD R07): as receitas ficam em código (src/lib/catalog).
-- Aqui só muda o livro: uma receita pode vir do catálogo, e a mesma receita
-- do catálogo não entra duas vezes no livro da mesma pessoa.

-- 1. Origem "catalogo" -------------------------------------------------------
-- Troca o check de origem (criado sem nome na 0004) por um com nome fixo.
do $$
declare
  c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    where con.conrelid = 'public.recipes'::regclass
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) like '%origin%'
  loop
    execute format('alter table public.recipes drop constraint %I', c.conname);
  end loop;
end;
$$;

alter table public.recipes
  add constraint recipes_origin_valid
  check (origin in ('site', 'instagram', 'texto', 'print', 'catalogo'));

-- 2. De qual receita do catálogo veio ---------------------------------------
alter table public.recipes
  add column if not exists catalog_slug text
  check (catalog_slug is null or catalog_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.recipes
  add constraint recipes_catalog_slug_origin
  check ((origin = 'catalogo') = (catalog_slug is not null));

create unique index if not exists recipes_user_catalog_slug_idx
  on public.recipes (user_id, catalog_slug)
  where catalog_slug is not null;

-- 3. save_recipe passa a gravar catalog_slug --------------------------------
-- Mesma assinatura da 0004; security invoker, o RLS continua valendo.
create or replace function public.save_recipe(p_recipe jsonb, p_ingredients jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.recipes (origin, source_url, source_name, title, servings, total_minutes, steps, catalog_slug)
  values (
    p_recipe->>'origin',
    nullif(p_recipe->>'source_url', ''),
    nullif(p_recipe->>'source_name', ''),
    p_recipe->>'title',
    (p_recipe->>'servings')::int,
    (p_recipe->>'total_minutes')::int,
    coalesce(array(select jsonb_array_elements_text(p_recipe->'steps')), '{}'),
    nullif(p_recipe->>'catalog_slug', '')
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

-- Editar receita: atualiza os dados e troca os ingredientes numa transação só.
-- security invoker: o RLS garante que só a dona edita.

create or replace function public.update_recipe(p_id uuid, p_recipe jsonb, p_ingredients jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.recipes set
    source_name = nullif(p_recipe->>'source_name', ''),
    title = p_recipe->>'title',
    servings = (p_recipe->>'servings')::int,
    total_minutes = (p_recipe->>'total_minutes')::int,
    steps = coalesce(array(select jsonb_array_elements_text(p_recipe->'steps')), '{}'),
    updated_at = now()
  where id = p_id;

  if not found then
    raise exception 'receita não encontrada';
  end if;

  delete from public.recipe_ingredients where recipe_id = p_id;

  insert into public.recipe_ingredients (recipe_id, position, raw_text, name, quantity, unit)
  select p_id, (i.ord - 1)::int, i.item->>'raw_text', i.item->>'name',
         (i.item->>'quantity')::numeric, nullif(i.item->>'unit', '')
  from jsonb_array_elements(p_ingredients) with ordinality as i(item, ord);

  return p_id;
end;
$$;

revoke all on function public.update_recipe(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.update_recipe(uuid, jsonb, jsonb) to authenticated;

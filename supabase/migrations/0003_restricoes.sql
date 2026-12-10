-- Restrições da pessoa (R02): alergias confirmadas e preferências.
-- Dado de saúde (LGPD): RLS ligado e cada pessoa só enxerga a própria linha.

create table if not exists public.user_restrictions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- "Não tenho alergia": precisa ser escolha explícita, não ausência de dado.
  no_allergies boolean not null default false,
  -- Itens da lista fechada (src/lib/allergy/allergens.ts).
  allergens text[] not null default '{}',
  -- Alergias fora da lista, digitadas pela pessoa. Checadas só pelo nome.
  other_allergies text[] not null default '{}',
  -- Só existe depois do "Confirmar". Sem isso, a pessoa volta para o onboarding.
  allergies_confirmed_at timestamptz,
  -- Preferências: orientam a sugestão, nunca bloqueiam.
  dislikes text[] not null default '{}',
  diet text,
  updated_at timestamptz not null default now(),

  constraint allergens_valid check (
    allergens <@ array[
      'leite', 'lactose', 'ovo', 'gluten', 'soja', 'amendoim',
      'castanhas', 'peixe', 'crustaceos', 'gergelim', 'mostarda'
    ]::text[]
  ),
  constraint no_allergies_means_empty check (
    not no_allergies or (cardinality(allergens) = 0 and cardinality(other_allergies) = 0)
  ),
  constraint diet_valid check (diet is null or diet in ('vegetariana', 'vegana')),
  constraint other_allergies_size check (cardinality(other_allergies) <= 10),
  constraint dislikes_size check (cardinality(dislikes) <= 30)
);

alter table public.user_restrictions enable row level security;

create policy "restricoes: ler a propria"
  on public.user_restrictions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "restricoes: criar a propria"
  on public.user_restrictions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "restricoes: editar a propria"
  on public.user_restrictions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Projetos novos do Supabase não expõem tabelas criadas pelo SQL Editor à API
-- (ver 0002). Sem delete: a exclusão vem junto com a da conta (on delete cascade).
grant select, insert, update on table public.user_restrictions to authenticated;

-- Tabela técnica do keep-alive (evita a pausa do plano gratuito).
-- RLS ligado e sem políticas: ninguém lê nem escreve pelo app;
-- só a rota de cron, com a chave secreta.
create table if not exists public.heartbeat (
  id smallint primary key,
  pinged_at timestamptz not null default now()
);

alter table public.heartbeat enable row level security;

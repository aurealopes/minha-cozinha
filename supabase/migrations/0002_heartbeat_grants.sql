-- Projetos novos do Supabase não expõem automaticamente as tabelas criadas
-- pelo SQL Editor para a API de dados. Sem este grant, a rota de keep-alive
-- (que usa a chave secreta, papel service_role) recebe "permission denied".
grant select, insert, update on table public.heartbeat to service_role;

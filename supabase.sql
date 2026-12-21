-- Rode no Supabase: SQL Editor > New query > Run
create table if not exists progresso (
  user_id uuid primary key references auth.users on delete cascade,
  dados jsonb not null,
  atualizado timestamptz not null default now()
);
alter table progresso enable row level security;
create policy "ler o proprio" on progresso for select using (auth.uid() = user_id);
create policy "inserir o proprio" on progresso for insert with check (auth.uid() = user_id);
create policy "atualizar o proprio" on progresso for update using (auth.uid() = user_id);

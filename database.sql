-- Vistula Task Manager Extended — demonstration database schema
-- Runs against a separate Supabase project/tables from the original
-- (basic) Task Manager assignment, so that assignment's data is untouched.

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean not null default false,
  category_id bigint references public.categories(id) on delete set null
);

-- Row Level Security: public demo policies only (no secret keys, no
-- service role key, no DB password are used or published anywhere in
-- this repository — only the public/publishable anon key in config.json).
alter table public.categories enable row level security;
alter table public.tasks enable row level security;

create policy "public read" on public.categories for select using (true);
create policy "public insert" on public.categories for insert with check (true);
create policy "public update" on public.categories for update using (true);
create policy "public delete" on public.categories for delete using (true);

create policy "public read" on public.tasks for select using (true);
create policy "public insert" on public.tasks for insert with check (true);
create policy "public update" on public.tasks for update using (true);
create policy "public delete" on public.tasks for delete using (true);

insert into public.categories (name) values ('University'), ('Work'), ('Personal');

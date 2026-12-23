-- Tablas de Bilbo. Pégalo entero en el SQL Editor de tu proyecto de Supabase y pulsa Run.
-- Se puede ejecutar más de una vez: no borra datos.
-- Cada persona ve y cambia solo lo suyo (seguridad por filas en las cuatro tablas).

create table if not exists public.bilbo_ajustes (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  datos jsonb not null default '{}'::jsonb
);
create table if not exists public.bilbo_ejercicios (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  incremento numeric,
  primary key (user_id, nombre)
);
create table if not exists public.bilbo_sesiones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha date not null,
  atleta text not null,
  unique (user_id, fecha, atleta)
);
create table if not exists public.bilbo_series (
  id bigint generated always as identity primary key,
  sesion_id uuid not null references public.bilbo_sesiones on delete cascade,
  orden int not null,
  ejercicio text not null,
  peso numeric,
  reps int
);
create index if not exists bilbo_series_sesion on public.bilbo_series (sesion_id);

alter table public.bilbo_ajustes enable row level security;
alter table public.bilbo_ejercicios enable row level security;
alter table public.bilbo_sesiones enable row level security;
alter table public.bilbo_series enable row level security;

drop policy if exists "solo lo mio" on public.bilbo_ajustes;
create policy "solo lo mio" on public.bilbo_ajustes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "solo lo mio" on public.bilbo_ejercicios;
create policy "solo lo mio" on public.bilbo_ejercicios for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "solo lo mio" on public.bilbo_sesiones;
create policy "solo lo mio" on public.bilbo_sesiones for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "solo lo mio" on public.bilbo_series;
create policy "solo lo mio" on public.bilbo_series for all to authenticated
  using (exists (select 1 from public.bilbo_sesiones s where s.id = sesion_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.bilbo_sesiones s where s.id = sesion_id and s.user_id = (select auth.uid())));

-- Sin entrar no se ve nada
revoke all on public.bilbo_ajustes, public.bilbo_ejercicios, public.bilbo_sesiones, public.bilbo_series from anon;
grant select, insert, update, delete on public.bilbo_ajustes, public.bilbo_ejercicios, public.bilbo_sesiones, public.bilbo_series to authenticated;

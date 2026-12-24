begin;

create unique index if not exists carteras_user_id_id_idx
  on public.carteras(user_id, id);

create table if not exists public.prestamos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  persona text not null check (length(trim(persona)) > 0),
  monto bigint not null check (monto > 0),
  fecha date not null default current_date,
  cartera_id uuid not null,
  nota text,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, cartera_id)
    references public.carteras(user_id, id) on delete restrict
);

create index if not exists prestamos_user_fecha_idx
  on public.prestamos(user_id, fecha desc);

create table if not exists public.abonos_prestamos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prestamo_id uuid not null,
  monto bigint not null check (monto > 0),
  fecha date not null default current_date,
  cartera_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (user_id, prestamo_id)
    references public.prestamos(user_id, id) on delete cascade,
  foreign key (user_id, cartera_id)
    references public.carteras(user_id, id) on delete restrict
);

create index if not exists abonos_prestamos_user_prestamo_fecha_idx
  on public.abonos_prestamos(user_id, prestamo_id, fecha desc);

alter table public.prestamos enable row level security;
alter table public.abonos_prestamos enable row level security;

drop policy if exists prestamos_owner_select on public.prestamos;
create policy prestamos_owner_select on public.prestamos
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists abonos_prestamos_owner_select on public.abonos_prestamos;
create policy abonos_prestamos_owner_select on public.abonos_prestamos
  for select to authenticated using (auth.uid() = user_id);

revoke all on public.prestamos, public.abonos_prestamos from anon, authenticated;
grant select on public.prestamos, public.abonos_prestamos to authenticated;

create or replace function public.registrar_prestamo(
  p_persona text,
  p_monto bigint,
  p_fecha date,
  p_cartera_id uuid,
  p_nota text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;
  if length(trim(coalesce(p_persona, ''))) = 0 or p_monto is null or p_monto <= 0 or p_fecha is null or p_cartera_id is null then
    raise exception 'Completa la persona, el monto, la fecha y la cartera';
  end if;
  if not exists (
    select 1 from public.carteras c
    where c.id = p_cartera_id and c.user_id = auth.uid()
  ) then
    raise exception 'La cartera no pertenece al usuario autenticado';
  end if;

  insert into public.prestamos(user_id, persona, monto, fecha, cartera_id, nota)
  values (auth.uid(), trim(p_persona), p_monto, p_fecha, p_cartera_id, nullif(trim(coalesce(p_nota, '')), ''))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.abonar_prestamo(
  p_prestamo_id uuid,
  p_monto bigint,
  p_fecha date,
  p_cartera_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prestamo public.prestamos%rowtype;
  v_abonado bigint;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;
  if p_prestamo_id is null or p_monto is null or p_monto <= 0 or p_fecha is null or p_cartera_id is null then
    raise exception 'Completa el monto, la fecha y la cartera que recibió el pago';
  end if;

  select * into v_prestamo
  from public.prestamos
  where id = p_prestamo_id and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'El préstamo no existe';
  end if;
  if not exists (
    select 1 from public.carteras c
    where c.id = p_cartera_id and c.user_id = auth.uid()
  ) then
    raise exception 'La cartera no pertenece al usuario autenticado';
  end if;

  select coalesce(sum(a.monto), 0) into v_abonado
  from public.abonos_prestamos a
  where a.prestamo_id = v_prestamo.id and a.user_id = auth.uid();
  if p_monto > v_prestamo.monto - v_abonado then
    raise exception 'El abono supera el saldo pendiente';
  end if;

  insert into public.abonos_prestamos(user_id, prestamo_id, monto, fecha, cartera_id)
  values (auth.uid(), v_prestamo.id, p_monto, p_fecha, p_cartera_id)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.registrar_prestamo(text, bigint, date, uuid, text) from public, anon;
revoke all on function public.abonar_prestamo(uuid, bigint, date, uuid) from public, anon;
grant execute on function public.registrar_prestamo(text, bigint, date, uuid, text) to authenticated;
grant execute on function public.abonar_prestamo(uuid, bigint, date, uuid) to authenticated;

commit;

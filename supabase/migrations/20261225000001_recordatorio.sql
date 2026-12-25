-- Recordatorio al final del día: si queda algo sin apuntar, un solo aviso a la hora que elija cada uno.
-- El texto dice cuántas cosas faltan, nunca cuáles ni sus valores: se ve con el móvil bloqueado.
create extension if not exists pg_cron;

create table privado.recordatorios (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  activo boolean not null default true, hora time not null default '21:30' check (hora between '18:00' and '23:30'),
  zona text not null default 'Europe/Madrid', ultimo date
);
alter table privado.recordatorios enable row level security;

/* Cosas sin apuntar de un atleta en una fecha, según lo que su preparador le lleva y el permiso que ha dado */
create function privado.sin_apuntar(_a uuid, _f date) returns int language sql stable security definer set search_path = '' as $$
  with r as (select clase, id, datos from public.registros where atleta_id = _a and not borrado),
  d as (select datos from r where clase = 'dia' and datos ->> 'fecha' = _f::text limit 1)
  select (case when exists (select 1 from r where clase = 'plan' and datos ->> 'tipo' = 'dieta' and datos ->> 'estado' = 'activo')
      and not exists (select 1 from d where datos ? 'dieta' or exists (select 1 from jsonb_each(coalesce(datos -> 'comidas', '{}')) c where c.value = 'true')
        or exists (select 1 from jsonb_each(coalesce(datos -> 'extras', '{}')) e where not coalesce((e.value ->> 'borrada')::boolean, false))) then 1 else 0 end)
    + (case when privado.permiso(_a) >= 4 and not exists (select 1 from d where datos ? 'agua' and datos ? 'sueno' and datos ? 'energia') then 1 else 0 end)
    + (case when exists (select 1 from r where clase = 'sesion' and datos ->> 'fecha' = _f::text and coalesce(datos -> 'fin', 'null') = 'null' and coalesce(datos -> 'series', '{}') <> '{}') then 1 else 0 end)
    + (select count(*)::int from r t where t.clase = 'tarea' and (t.datos ->> 'activa')::boolean and t.datos ->> 'repetir' = 'diaria' and t.datos ->> 'creada' <= _f::text
        and not exists (select 1 from r c where c.clase = 'cumplida' and c.datos ->> 'tareaId' = t.id and c.datos ->> 'periodo' = _f::text and (c.datos ->> 'hecha')::boolean)) $$;

/* Lo llama el reloj cada diez minutos. Quien abre la app más tarde de su hora no recibe el de ayer: solo vale el mismo día */
create function privado.recordar(_ahora timestamptz default now()) returns int language plpgsql security definer set search_path = '' as $$
declare p record; l timestamp; n int; van int := 0;
begin
  for p in select f.id, coalesce(q.hora, '21:30') hora, coalesce(q.zona, 'Europe/Madrid') zona, q.ultimo from public.perfiles f left join privado.recordatorios q on q.perfil_id = f.id
    where f.rol = 'atleta' and coalesce(q.activo, true) and privado.permiso(f.id) > 0 and exists (select 1 from privado.moviles m where m.perfil_id = f.id)
  loop
    begin
      l := _ahora at time zone p.zona; if l::time < p.hora or p.ultimo = l::date then continue; end if;
      n := privado.sin_apuntar(p.id, l::date); if n = 0 then continue; end if;
      insert into privado.recordatorios (perfil_id, ultimo) values (p.id, l::date) on conflict (perfil_id) do update set ultimo = excluded.ultimo;
      perform privado.avisa(p.id, 'cierre', 'Cierra tu día', case n when 1 then 'Te queda una cosa por apuntar.' else 'Te quedan ' || n || ' cosas por apuntar.' end || ' Es un minuto.', '/hoy'); van := van + 1;
    exception when others then null; -- el fallo de uno no deja sin aviso a los demás
    end;
  end loop;
  return van;
end $$;

create function public.recordatorio() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('activo', coalesce(max(q.activo::int), 1) = 1, 'hora', to_char(coalesce(max(q.hora), '21:30'), 'HH24:MI')) from privado.recordatorios q where q.perfil_id = auth.uid() $$;
create function public.fijar_recordatorio(activo boolean, hora text, zona text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = zona) then raise exception 'Zona horaria desconocida'; end if;
  if fijar_recordatorio.hora !~ '^[0-2][0-9]:[0-5][0-9]$' or fijar_recordatorio.hora::time not between '18:00' and '23:30' then raise exception 'La hora tiene que estar entre las 18:00 y las 23:30'; end if;
  insert into privado.recordatorios as r (perfil_id, activo, hora, zona) values (auth.uid(), fijar_recordatorio.activo, fijar_recordatorio.hora::time, fijar_recordatorio.zona)
    on conflict (perfil_id) do update set activo = excluded.activo, hora = excluded.hora, zona = excluded.zona;
end $$;
revoke execute on function public.recordatorio(), public.fijar_recordatorio(boolean, text, text) from public, anon, authenticated;
grant execute on function public.recordatorio(), public.fijar_recordatorio(boolean, text, text) to authenticated;
revoke execute on function privado.recordar(timestamptz), privado.sin_apuntar(uuid, date) from public, anon, authenticated;
select cron.schedule('recordatorio-del-dia', '*/10 * * * *', 'select privado.recordar()');

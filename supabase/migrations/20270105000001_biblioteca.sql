-- Biblioteca privada de rutinas del preparador. Solo añade: nada de lo que ya hay cambia, y la web de antes sigue igual con ella puesta.
-- El contenido no viaja con la sincronización ni está en la web: se pide bloque a bloque y solo se le da a su dueño. El cliente nunca la ve; recibe una copia dentro de su rutina, cuando se aprueba.
-- Vuelta atrás: supabase/reversion/20270105_biblioteca.sql
create table if not exists privado.biblioteca (
  propietario uuid not null references public.perfiles (id) on delete cascade,
  ref text not null check (ref ~ '^[A-Z]-[0-9]{3}$'), version int not null check (version > 0),
  ficha jsonb not null check (pg_column_size(ficha) < 8000), contenido jsonb check (pg_column_size(contenido) < 200000), huella text not null, traza jsonb,
  creada timestamptz not null default now(), primary key (propietario, ref, version)
);
alter table privado.biblioteca enable row level security;
revoke all on privado.biblioteca from public, anon, authenticated;
comment on table privado.biblioteca is 'Cada versión se queda: lo que se dio a un cliente siempre se puede contrastar con lo que decía entonces';

/* Las fichas, sin el contenido: con esto se busca y se elige */
create or replace function public.biblioteca_indice() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(b.ficha || jsonb_build_object('ref', b.ref, 'v', b.version) order by b.ref), '[]') from (select distinct on (ref) ref, version, ficha from privado.biblioteca where propietario = y.id order by ref, version desc) b);
end $$;
/* Un bloque entero */
create or replace function public.biblioteca_ver(referencia text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return (select jsonb_build_object('ref', b.ref, 'v', b.version, 'contenido', b.contenido, 'traza', b.traza) from privado.biblioteca b where b.propietario = y.id and b.ref = referencia order by b.version desc limit 1);
end $$;
/* La carga la hace quien administra la base. Repetirla no duplica: solo entra lo que ha cambiado, como versión nueva. */
create or replace function privado.cargar_biblioteca(duenyo uuid, filas jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f jsonb; p privado.biblioteca; nuevas int := 0; cambiadas int := 0; iguales int := 0;
begin
  if not exists (select 1 from public.perfiles where id = duenyo and rol = 'preparador') then raise exception 'El destino no es un preparador'; end if;
  for f in select * from jsonb_array_elements(filas) loop
    select * into p from privado.biblioteca where propietario = duenyo and ref = f #>> '{ficha,ref}' order by version desc limit 1;
    if p.ref is not null and p.huella = f ->> 'huella' then iguales := iguales + 1; continue; end if;
    insert into privado.biblioteca (propietario, ref, version, ficha, contenido, huella, traza) values (duenyo, f #>> '{ficha,ref}', coalesce(p.version, 0) + 1, f -> 'ficha', nullif(f -> 'contenido', 'null'), f ->> 'huella', f -> 'traza');
    if p.ref is null then nuevas := nuevas + 1; else cambiadas := cambiadas + 1; end if;
  end loop;
  return jsonb_build_object('nuevas', nuevas, 'cambiadas', cambiadas, 'iguales', iguales);
end $$;
revoke execute on function privado.cargar_biblioteca(uuid, jsonb), public.biblioteca_indice(), public.biblioteca_ver(text) from public, anon, authenticated;
grant execute on function public.biblioteca_indice(), public.biblioteca_ver(text) to authenticated;

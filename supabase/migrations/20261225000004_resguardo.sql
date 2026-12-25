-- Copias automáticas y fallos de la app. El plan gratuito no hace copias: las hace la propia base cada noche.
-- Cubren un borrado o un cambio por error. Si se perdiera el proyecto entero, la que vale es la que descarga el preparador.
create table privado.copias (
  espacio uuid not null references public.perfiles (id) on delete cascade, dia date not null, marca text not null, datos jsonb not null,
  primary key (espacio, dia)
);
alter table privado.copias enable row level security;

/* Una por persona y día, solo si algo ha cambiado; se guardan las siete últimas. Al borrar la cuenta se van con ella. */
create function privado.copiar(_dia date default (now() at time zone 'Europe/Madrid')::date) returns int language plpgsql security definer set search_path = '' as $$
declare p record; m text; van int := 0;
begin
  for p in select id from public.perfiles loop
    select coalesce((select max(seq) from public.registros where espacio = p.id), 0) || '/' || (select count(*) || '/' || coalesce(max(greatest(creado, leido, editado))::text, '') from public.mensajes where atleta_id = p.id) into m;
    if m = '0/0/' or m = (select marca from privado.copias where espacio = p.id order by dia desc limit 1) then continue; end if;
    insert into privado.copias (espacio, dia, marca, datos) values (p.id, _dia, m, jsonb_build_object(
      'registros', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.registros r where r.espacio = p.id), 'mensajes', (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from public.mensajes q where q.atleta_id = p.id)))
      on conflict (espacio, dia) do update set marca = excluded.marca, datos = excluded.datos;
    delete from privado.copias c where c.espacio = p.id and c.dia not in (select d.dia from privado.copias d where d.espacio = p.id order by d.dia desc limit 7);
    van := van + 1;
  end loop;
  delete from privado.fallos where ultimo < now() - interval '30 days';
  return van;
end $$;

/* Vuelve a dejar lo de una persona como estaba en una copia, también lo borrado. Lo creado después no se toca. Solo desde el editor SQL:
   select privado.recuperar('<id de la persona>', '2027-01-15'); */
create function privado.recuperar(_espacio uuid, _dia date) returns int language plpgsql security definer set search_path = '' as $$
declare c jsonb; n int; q int; prep uuid; t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  select datos into c from privado.copias where espacio = _espacio and dia = _dia;
  if c is null then raise exception 'No hay copia de ese día'; end if;
  select coalesce(preparador_id, id) into prep from public.perfiles where id = _espacio;
  perform pg_advisory_xact_lock(hashtextextended(prep::text, 7));
  insert into public.registros as r (espacio, id, clase, atleta_id, datos, borrado, at, autor)
    select x.espacio, x.id, x.clase, x.atleta_id, x.datos, x.borrado, t, x.autor from jsonb_populate_recordset(null::public.registros, c -> 'registros') x order by (x.datos ->> 'estado' = 'activo') nulls first
    on conflict (espacio, id) do update set datos = excluded.datos, borrado = excluded.borrado, at = excluded.at, autor = excluded.autor, seq = nextval('privado.orden_cambios') where (r.datos, r.borrado) is distinct from (excluded.datos, excluded.borrado);
  get diagnostics n = row_count;
  insert into public.mensajes select m.* from jsonb_populate_recordset(null::public.mensajes, c -> 'mensajes') m on conflict do nothing; get diagnostics q = row_count;
  insert into public.auditoria (preparador_id, quien, accion, detalle) values (prep, prep, 'Copia automática recuperada', n + q || ' elementos');
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (prep, _espacio);
  return n + q;
end $$;

/* Fallos de la app en los móviles: qué ha fallado y en qué pantalla, sin quién ni ningún dato suyo. Se borran a los 30 días. */
create table privado.fallos (huella text primary key, version text not null, rol text not null, texto text not null, pantalla text not null, veces int not null default 1, primero timestamptz not null default now(), ultimo timestamptz not null default now());
alter table privado.fallos enable row level security;
create function public.anotar_fallo(version text, texto text, pantalla text) returns void language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); h text := md5(anotar_fallo.version || '|' || anotar_fallo.texto || '|' || anotar_fallo.pantalla);
begin
  if y.id is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  update privado.fallos f set veces = f.veces + 1, ultimo = now() where f.huella = h; if found then return; end if;
  if (select count(*) from privado.fallos) >= 300 then return; end if;
  insert into privado.fallos (huella, version, rol, texto, pantalla) values (h, left(anotar_fallo.version, 40), y.rol, left(anotar_fallo.texto, 900), left(anotar_fallo.pantalla, 80)) on conflict do nothing;
end $$;

revoke execute on function privado.copiar(date), privado.recuperar(uuid, date), public.anotar_fallo(text, text, text) from public, anon, authenticated;
grant execute on function public.anotar_fallo(text, text, text) to authenticated;
select cron.schedule('copia-de-la-noche', '20 2 * * *', 'select privado.copiar()');

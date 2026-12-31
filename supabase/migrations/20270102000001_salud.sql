-- Apple Salud y Health Connect. Dos clases nuevas de registro, las dos del atleta: `salud` (un resumen por día) y `conexion` (el móvil que lo manda).
--   Permiso propio, aparte del general: qué datos, y si los ve su preparador. Sin él no entra nada; lo que no se ha marcado se rechaza aquí, no solo en la app.
--   Su preparador solo los recibe si se comparten con él en concreto. Al dejar de compartir, desaparecen también de sus dispositivos.
--   De lo borrado no queda el contenido, y no viaja en las copias de seguridad.
-- Solo añade. No toca ninguna fila y se puede repetir. Vuelta atrás: supabase/reversion/20270102_salud.sql
create table if not exists public.salud_consentimientos (
  id bigint generated always as identity primary key, perfil_id uuid not null references public.perfiles (id) on delete cascade,
  /* con quién se comparte: si cambia de preparador, el nuevo no hereda el permiso */ preparador_id uuid not null references public.perfiles (id) on delete cascade,
  version text not null check (version ~ '^[0-9]{1,4}$'), texto_sha256 text not null check (texto_sha256 ~ '^[0-9a-f]{64}$'), metricas text[] not null, compartir boolean not null, dado timestamptz not null default now(), retirado timestamptz);
create unique index if not exists salud_consentimientos_uno on public.salud_consentimientos (perfil_id) where retirado is null;
create index if not exists salud_consentimientos_prep on public.salud_consentimientos (preparador_id);
create index if not exists salud_consentimientos_perfil on public.salud_consentimientos (perfil_id);
alter table public.salud_consentimientos enable row level security;
revoke all on public.salud_consentimientos from public, anon, authenticated;
grant select on public.salud_consentimientos to authenticated;
drop policy if exists "mi permiso de salud" on public.salud_consentimientos;
create policy "mi permiso de salud" on public.salud_consentimientos for select to authenticated using (perfil_id = (select auth.uid()));

/* Llave del móvil para mandar resúmenes con la app cerrada. Solo sirve para eso y solo de esa persona; aquí se guarda su huella, nunca la llave. */
create table if not exists privado.salud_llaves (huella text primary key check (huella ~ '^[0-9a-f]{64}$'), perfil_id uuid not null references public.perfiles (id) on delete cascade, conexion text not null, creada timestamptz not null default now(), usada timestamptz);
create index if not exists salud_llaves_perfil on privado.salud_llaves (perfil_id);
alter table privado.salud_llaves enable row level security;
revoke all on privado.salud_llaves from public, anon, authenticated;

create or replace function privado.salud_de(a uuid) returns public.salud_consentimientos language sql stable security definer set search_path = '' as $$ select c from public.salud_consentimientos c where c.perfil_id = a and c.retirado is null $$;
create or replace function privado.comparte_salud(a uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.consiente(a) and exists (select 1 from public.salud_consentimientos c join public.perfiles p on p.id = c.perfil_id where c.perfil_id = a and c.retirado is null and c.compartir and c.preparador_id = p.preparador_id) $$;
/* Lo que se cuenta del permiso: entero a la propia persona; a su preparador, solo si lo comparte con él */
create or replace function privado.permiso_salud(a uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('metricas', c.metricas, 'compartir', c.compartir, 'version', c.version, 'dado', c.dado) from public.salud_consentimientos c where c.perfil_id = a and c.retirado is null and (a = (select auth.uid()) or privado.comparte_salud(a)) $$;
/* a qué dato pertenece cada clave del resumen, y entre qué límites tiene sentido. Los mismos que en src/dominio/salud.ts */
create or replace function privado.clave_salud(k text) returns table (metrica text, a numeric, b numeric) language sql immutable set search_path = '' as $$
  select q.m, q.a, q.b from (values ('pasos','pasos',1,150000), ('peso','peso',25,350), ('sueno','sueno',0.2,24), ('profundo','sueno',0,24), ('rem','sueno',0,24), ('ligero','sueno',0,24), ('fcr','fcr',25,150), ('distancia','distancia',0.01,300), ('activas','activas',1,15000), ('basal','basal',300,6000), ('hrv','hrv',3,400), ('fcs','fcs',25,150), ('vo2','vo2',10,100), ('kcal','comida',1,15000), ('p','comida',0,1500), ('h','comida',0,2500), ('g','comida',0,1500), ('fib','comida',0,500), ('agua','agua',0.01,20), ('grasa','grasa',2,75), ('magra','magra',15,200)) q (k, m, a, b) where q.k = clave_salud.k $$;
revoke execute on function privado.salud_de(uuid), privado.comparte_salud(uuid), privado.permiso_salud(uuid), privado.clave_salud(text) from public, anon, authenticated;
grant execute on function privado.comparte_salud(uuid) to authenticated; -- la usa la política de lectura

create or replace function privado.vigila_salud() returns trigger language plpgsql security definer set search_path = '' as $$
declare c public.salud_consentimientos; q record; l record;
begin
  if new.borrado then new.datos := '{}'; return new; end if; -- de lo borrado no queda el contenido
  if new.atleta_id is null or length(new.datos::text) > 20000 then raise exception 'Datos no válidos'; end if;
  c := privado.salud_de(new.atleta_id);
  if new.clase = 'conexion' then
    if new.datos ->> 'de' is null or new.datos ->> 'de' not in ('apple', 'android') or coalesce(new.datos ->> 'estado', '') not in ('activa', 'quitada', 'sustituida') then raise exception 'Datos no válidos'; end if;
    if new.datos ->> 'estado' = 'activa' then
      if c.id is null then raise exception 'Falta aceptar el permiso de Salud y dispositivos'; end if;
      -- una que ya se sustituyó o se quitó no revive sola: habría dos móviles mandando lo mismo
      if tg_op = 'UPDATE' and not old.borrado and old.datos ->> 'estado' <> 'activa' then raise exception 'Este móvil ya no es el conectado'; end if;
      update public.registros set datos = datos || '{"estado":"sustituida"}', at = new.at, seq = nextval('privado.orden_cambios') where espacio = new.espacio and clase = 'conexion' and id <> new.id and not borrado and datos ->> 'estado' = 'activa';
      delete from privado.salud_llaves where perfil_id = new.atleta_id and conexion <> new.id;
    else delete from privado.salud_llaves where perfil_id = new.atleta_id and conexion = new.id; end if;
    return new;
  end if;
  if c.id is null then raise exception 'Falta aceptar el permiso de Salud y dispositivos'; end if;
  if new.id <> new.atleta_id || ':salud:' || coalesce(new.datos ->> 'fecha', '') or new.datos ->> 'fecha' !~ '^\d{4}-\d\d-\d\d$' or (new.datos ->> 'fecha')::date not between current_date - 400 and current_date + 1 then raise exception 'Datos no válidos'; end if;
  if not exists (select 1 from public.registros r where r.espacio = new.espacio and r.clase = 'conexion' and not r.borrado and r.id = new.datos ->> 'conexion' and r.datos ->> 'estado' = 'activa') then raise exception 'Este móvil ya no es el conectado'; end if;
  if jsonb_typeof(new.datos -> 'v') is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  for q in select key, value from jsonb_each(new.datos -> 'v') loop
    select * into l from privado.clave_salud(q.key);
    if l.metrica is null or jsonb_typeof(q.value) <> 'number' then raise exception 'Datos no válidos'; end if;
    if not l.metrica = any (c.metricas) then raise exception 'Hay un dato que no has aceptado compartir'; end if;
    if (q.value #>> '{}')::numeric not between l.a and l.b then raise exception 'Hay un dato con un valor imposible'; end if;
  end loop;
  if new.datos ? 'entrenos' and (not 'entrenos' = any (c.metricas) or jsonb_typeof(new.datos -> 'entrenos') <> 'array' or jsonb_array_length(new.datos -> 'entrenos') > 40) then raise exception 'Hay un dato que no has aceptado compartir'; end if;
  return new;
end $$;
revoke execute on function privado.vigila_salud() from public, anon, authenticated;
drop trigger if exists vigila_salud on public.registros;
create trigger vigila_salud before insert or update of datos, borrado, clase, id, atleta_id on public.registros for each row when (new.clase in ('salud', 'conexion')) execute function privado.vigila_salud();

do $salud$
declare def text; f text; suyas text[]; nuevas constant text[] := array['salud', 'conexion'];
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  select array_agg(distinct m[1]) into suyas from regexp_matches(def, '''(\w+)''', 'g') m;
  if coalesce(cardinality(suyas), 0) < 36 then raise exception 'La lista de clases no es la esperada: revisar antes de aplicar'; end if;
  if not suyas @> nuevas then
    alter table public.registros drop constraint registros_clase_check;
    execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(k), ', ' order by k) from (select distinct unnest(suyas || nuevas) k) q) || '))';
  end if;

  -- las escribe y las borra solo la propia persona
  f := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  if position('''conexion''' in f) = 0 then
    if position('''vitrina'', ''acuse'', ''actividad'') then' in f) = 0 or position('(y.rol <> ''preparador'' and p.clase not in (''medida'', ''pausa'', ''despensa'', ''toma'', ''marca'', ''actividad'')) or p.clase not in (' in f) = 0 then raise exception 'privado.aplicar ha cambiado: revisar a mano'; end if;
    f := replace(f, '''vitrina'', ''acuse'', ''actividad'') then', '''vitrina'', ''acuse'', ''actividad'', ''salud'', ''conexion'') then');
    f := replace(f, '(y.rol <> ''preparador'' and p.clase not in (''medida'', ''pausa'', ''despensa'', ''toma'', ''marca'', ''actividad'')) or p.clase not in (', '(p.clase in (''salud'', ''conexion'') and y.id <> _atleta) or (y.rol <> ''preparador'' and p.clase not in (''salud'', ''conexion'', ''medida'', ''pausa'', ''despensa'', ''toma'', ''marca'', ''actividad'')) or p.clase not in (''salud'', ''conexion'', ');
    execute f;
  end if;

  f := pg_get_functiondef('privado.visible(uuid, uuid, text, jsonb)'::regprocedure);
  if position('comparte_salud' in f) = 0 then
    if position('when atleta <> (select auth.uid()) then true' in f) = 0 then raise exception 'privado.visible ha cambiado: revisar a mano'; end if;
    execute replace(f, 'when atleta <> (select auth.uid()) then true', 'when atleta <> (select auth.uid()) then clase not in (''salud'', ''conexion'') or privado.comparte_salud(atleta)');
  end if;

  -- a quien ya no se le comparte le llega como borrado y sin contenido: así desaparece también de sus dispositivos
  f := pg_get_functiondef('public.sincronizar(bigint, jsonb)'::regprocedure);
  if position('comparte_salud' in f) = 0 then
    if position('jsonb_agg(privado.fila(r) order by k.seq)' in f) = 0 or position('''permiso'', privado.permiso(f.id)))' in f) = 0 or position('mios := array(select privado.mis_atletas());' in f) = 0 then raise exception 'sincronizar ha cambiado: revisar a mano'; end if;
    f := replace(f, 'jsonb_agg(privado.fila(r) order by k.seq)', 'jsonb_agg(case when r.clase in (''salud'', ''conexion'') and r.atleta_id <> y.id and not r.atleta_id = any (con_salud) then privado.fila(r) || ''{"borrado":true,"datos":{}}'' else privado.fila(r) end order by k.seq)');
    f := replace(f, '''permiso'', privado.permiso(f.id)))', '''permiso'', privado.permiso(f.id), ''salud'', privado.permiso_salud(f.id)))');
    f := replace(f, 'mios := array(select privado.mis_atletas());', 'mios := array(select privado.mis_atletas()); con_salud := array(select q from unnest(mios) q where q <> y.id and privado.comparte_salud(q));');
    f := replace(f, 'mios uuid[];', 'mios uuid[]; con_salud uuid[] := ''{}'';');
    execute f;
  end if;

  -- las copias no la llevan: vuelve a salir del móvil, y lo que la persona borra queda borrado de verdad
  f := pg_get_functiondef('public.copia_completa()'::regprocedure);
  if position('conexion' in f) = 0 then
    if position('jsonb_agg(to_jsonb(r)), ' in f) = 0 then raise exception 'copia_completa ha cambiado: revisar a mano'; end if;
    execute replace(f, 'jsonb_agg(to_jsonb(r)), ', 'jsonb_agg(to_jsonb(r)) filter (where r.clase not in (''salud'', ''conexion'')), ');
  end if;
  f := pg_get_functiondef('privado.copiar(date)'::regprocedure);
  if position('conexion' in f) = 0 then
    if position('jsonb_agg(to_jsonb(r)), ' in f) = 0 then raise exception 'copiar ha cambiado: revisar a mano'; end if;
    execute replace(f, 'jsonb_agg(to_jsonb(r)), ', 'jsonb_agg(to_jsonb(r)) filter (where r.clase not in (''salud'', ''conexion'')), ');
  end if;
  f := pg_get_functiondef('public.restaurar_copia(jsonb)'::regprocedure);
  if position('conexion' in f) = 0 then
    if position('copia -> ''registros'')),' in f) = 0 then raise exception 'restaurar_copia ha cambiado: revisar a mano'; end if;
    execute replace(f, 'copia -> ''registros'')),', 'copia -> ''registros'') where clase not in (''salud'', ''conexion'')),');
  end if;
  -- quien se lleva sus datos se los lleva todos; su preparador, solo si se comparten con él
  f := pg_get_functiondef('public.exportar_cliente(uuid)'::regprocedure);
  if position('conexion' in f) = 0 then
    if position('jsonb_agg(to_jsonb(r) order by r.seq), ' in f) = 0 or position('''registros'', (' in f) = 0 then raise exception 'exportar_cliente ha cambiado: revisar a mano'; end if;
    f := replace(f, 'jsonb_agg(to_jsonb(r) order by r.seq), ', 'jsonb_agg(to_jsonb(r) order by r.seq) filter (where soy or r.clase not in (''salud'', ''conexion'') or privado.comparte_salud(atleta)), ');
    execute replace(f, '''registros'', (', '''permisos_salud'', (select coalesce(jsonb_agg(to_jsonb(s) order by s.id), ''[]'') from public.salud_consentimientos s where soy and s.perfil_id = atleta), ''registros'', (');
  end if;
end $salud$;
revoke execute on function privado.aplicar(jsonb, public.perfiles), privado.copiar(date) from public, anon, authenticated;

/* Aceptar, o cambiar lo aceptado. Lo que se deja de compartir se borra; lo anterior queda apuntado con su fecha de retirada. */
create or replace function public.salud_consentir(metricas text[], compartir boolean, version text, texto_sha256 text) returns void language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); antes public.salud_consentimientos;
begin
  if y.id is null or y.rol <> 'atleta' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if not privado.consiente(y.id) then raise exception 'Falta tu permiso general'; end if;
  if coalesce(cardinality(metricas), 0) not between 1 and 15 or not metricas <@ array['pasos','peso','sueno','entrenos','fcr','distancia','activas','basal','hrv','fcs','vo2','comida','agua','grasa','magra'] or compartir is null then raise exception 'Elige al menos un dato'; end if;
  perform pg_advisory_xact_lock(hashtextextended(y.preparador_id::text, 7));
  antes := privado.salud_de(y.id);
  update public.salud_consentimientos set retirado = now() where perfil_id = y.id and retirado is null;
  insert into public.salud_consentimientos (perfil_id, preparador_id, version, texto_sha256, metricas, compartir) values (y.id, y.preparador_id, version, texto_sha256, metricas, compartir);
  if antes.id is not null and not antes.metricas <@ metricas then
    update public.registros r set at = greatest(r.at, (extract(epoch from clock_timestamp()) * 1000)::bigint), datos = (case when 'entrenos' = any (metricas) then r.datos else r.datos - 'entrenos' end) || jsonb_build_object('v', (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(r.datos -> 'v') e where (select c.metrica from privado.clave_salud(e.key) c) = any (metricas)))
      where r.espacio = y.id and r.clase = 'salud' and not r.borrado and r.datos ->> 'conexion' in (select id from public.registros where espacio = y.id and clase = 'conexion' and not borrado and datos ->> 'estado' = 'activa');
    -- de un móvil que ya no manda no se puede volver a guardar: esos días se borran enteros
    update public.registros r set borrado = true, at = greatest(r.at, (extract(epoch from clock_timestamp()) * 1000)::bigint) where r.espacio = y.id and r.clase = 'salud' and not r.borrado and exists (select 1 from jsonb_each(r.datos -> 'v') e where (select c.metrica from privado.clave_salud(e.key) c) <> all (metricas));
  end if;
  perform privado.salud_mueve(y.id); -- llegan, o se van, de los dispositivos de su preparador
end $$;
/* Repite el envío de sus días sin volver a validarlos: solo cambia el orden */
create or replace function privado.salud_mueve(a uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.registros set seq = nextval('privado.orden_cambios') where espacio = a and clase in ('salud', 'conexion');
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (a, (select preparador_id from public.perfiles where id = a));
end $$;
/* Desconectar deja de leer y conserva lo recogido, compartido como estaba. Con `borrar`, se retira el permiso y desaparece todo. */
create or replace function public.salud_retirar(borrar boolean) returns void language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if y.id is null or y.rol <> 'atleta' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(y.preparador_id::text, 7));
  delete from privado.salud_llaves where perfil_id = y.id;
  update public.registros set datos = datos || '{"estado":"quitada"}', at = greatest(at, t) where espacio = y.id and clase = 'conexion' and not borrado and datos ->> 'estado' = 'activa';
  if borrar then update public.registros set borrado = true, at = greatest(at, t), autor = y.id where espacio = y.id and clase in ('salud', 'conexion') and not borrado; update public.salud_consentimientos set retirado = now() where perfil_id = y.id and retirado is null; end if;
  insert into public.auditoria (preparador_id, quien, accion, detalle) values (y.preparador_id, y.id, case when borrar then 'Datos del móvil borrados' else 'Móvil desconectado' end, y.nombre);
  perform privado.salud_mueve(y.id);
end $$;
/* El móvil conectado deja la huella de su llave. La anterior deja de valer. */
create or replace function public.salud_llave(conexion text, huella text) returns void language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.id is null or y.rol <> 'atleta' or privado.salud_de(y.id) is null or not exists (select 1 from public.registros r where r.espacio = y.id and r.clase = 'conexion' and not r.borrado and r.id = salud_llave.conexion and r.datos ->> 'estado' = 'activa') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  delete from privado.salud_llaves where perfil_id = y.id;
  insert into privado.salud_llaves (huella, perfil_id, conexion) values (salud_llave.huella, y.id, salud_llave.conexion);
end $$;
/* Envío con la app cerrada, sin sesión: solo con la llave. Solo añade o actualiza; borrar un día es cosa de la app abierta. */
create or replace function public.salud_subir(llave text, dias jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare k privado.salud_llaves; p public.perfiles; c jsonb; q jsonb; antes public.registros; n int := 0; t bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint; nuevo jsonb; _id text; suyas text[]; v jsonb;
begin
  select * into k from privado.salud_llaves where huella = encode(sha256(convert_to(coalesce(llave, ''), 'utf8')), 'hex');
  if k.huella is null or not privado.consiente(k.perfil_id) then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if jsonb_typeof(dias) is distinct from 'array' or jsonb_array_length(dias) > 31 then raise exception 'Envío no válido'; end if;
  select * into p from public.perfiles where id = k.perfil_id; select datos into c from public.registros where espacio = p.id and id = k.conexion and not borrado;
  if c is null then raise exception 'Sin permiso' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(p.preparador_id, p.id)::text, 7));
  suyas := (privado.salud_de(p.id)).metricas; if suyas is null then raise exception 'Sin permiso' using errcode = '42501'; end if;
  for q in select * from jsonb_array_elements(dias) loop
    -- lo que no ha aceptado o es imposible se deja fuera: aquí no hay nadie delante para corregirlo, y un valor raro no debe parar los demás
    select coalesce(jsonb_object_agg(e.key, e.value), '{}') into v from jsonb_each(case when jsonb_typeof(q -> 'v') = 'object' then q -> 'v' else '{}' end) e cross join lateral privado.clave_salud(e.key) l where jsonb_typeof(e.value) = 'number' and l.metrica = any (suyas) and (e.value #>> '{}')::numeric between l.a and l.b;
    if not 'entrenos' = any (suyas) then q := q - 'entrenos'; end if; if v = '{}' and not q ? 'entrenos' then continue; end if;
    _id := p.id || ':salud:' || coalesce(q ->> 'fecha', '');
    select * into antes from public.registros where espacio = p.id and id = _id for update;
    nuevo := jsonb_build_object('fecha', q -> 'fecha', 'de', c -> 'de', 'conexion', k.conexion, 'v', (case when antes.id is null or antes.borrado then '{}'::jsonb else antes.datos -> 'v' end) || v, 'completo', coalesce(q -> 'completo', 'false'), 'zona', left(coalesce(q ->> 'zona', ''), 60), 'leido', now());
    nuevo := nuevo || jsonb_strip_nulls(jsonb_build_object('entrenos', coalesce(q -> 'entrenos', case when not antes.borrado then antes.datos -> 'entrenos' end), 'hrvm', coalesce(q -> 'hrvm', case when not antes.borrado then antes.datos -> 'hrvm' end), 'origen', coalesce(q -> 'origen', case when not antes.borrado then antes.datos -> 'origen' end)));
    if antes.id is not null and not antes.borrado and antes.datos - 'leido' = nuevo - 'leido' then continue; end if;
    insert into public.registros (espacio, id, clase, atleta_id, datos, at, autor) values (p.id, _id, 'salud', p.id, nuevo, t, p.id)
      on conflict (espacio, id) do update set datos = excluded.datos, borrado = false, at = greatest(public.registros.at, excluded.at), autor = excluded.autor, seq = nextval('privado.orden_cambios');
    n := n + 1;
  end loop;
  update privado.salud_llaves set usada = now() where huella = k.huella;
  -- «última vez» se renueva como mucho cada media hora: no hace falta avisar a nadie de cada lectura
  if n > 0 or (c ->> 'ultima') is null or (c ->> 'ultima')::timestamptz < now() - interval '30 minutes' then
    update public.registros set datos = (datos - 'fallo') || jsonb_build_object('ultima', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), at = t, seq = nextval('privado.orden_cambios') where espacio = p.id and id = k.conexion;
    update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (p.id, p.preparador_id);
  end if;
  return n;
end $$;
/* A los 13 meses se borra solo */
create or replace function privado.salud_caduca() returns integer language plpgsql security definer set search_path = '' as $$
declare n int; begin
  update public.registros set borrado = true, seq = nextval('privado.orden_cambios') where clase = 'salud' and not borrado and datos ->> 'fecha' < (current_date - 395)::text; get diagnostics n = row_count; return n; end $$;
revoke execute on function privado.salud_mueve(uuid), privado.salud_caduca() from public, anon, authenticated;
revoke execute on function public.salud_consentir(text[], boolean, text, text), public.salud_retirar(boolean), public.salud_llave(text, text), public.salud_subir(text, jsonb) from public, anon, authenticated;
grant execute on function public.salud_consentir(text[], boolean, text, text), public.salud_retirar(boolean), public.salud_llave(text, text) to authenticated;
grant execute on function public.salud_subir(text, jsonb) to anon, authenticated;
select cron.schedule('salud-caduca', '50 3 * * *', 'select privado.salud_caduca()');

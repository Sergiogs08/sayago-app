-- Preparación híbrida, oposiciones y rendimiento. Siete clases nuevas, privadas de cada atleta y su preparador:
--   actividad: lo que hace fuera del gimnasio (carrera, natación, pádel…). La escribe el atleta.
--   marca: resultado de una prueba. La apuntan los dos; darla por buena, solo el preparador.
--   convocatoria, referencia, temporada, ajuste, autorizacion: las escribe el preparador y el atleta las lee.
-- Solo añade. No toca ninguna fila de las que hay y se puede repetir sin daño. Lee la lista de clases y privado.aplicar como estén y suma lo suyo.
-- Vuelta atrás: supabase/reversion/20261231_deporte.sql
do $deporte$
declare def text; f text; n text; i int;
  nuevas constant text[] := array['actividad', 'marca', 'convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion'];
  suyas text[];
  -- cada trozo tiene que estar una sola vez; si no, otra versión lo ha cambiado y hay que mirarlo a mano
  de constant text[] := array[
    'p.clase not in (''medida'', ''pausa'', ''despensa'', ''toma'')',
    'p.clase not in (''nota'', ''aplazada'',',
    '''inicial'', ''vitrina'', ''acuse'') then',
    'elsif _clase = ''toma'' then null;',
    '_clase = ''medida'' and not p.borrado then _datos := privado.unir_medida(p.datos, _datos);',
    'and not jsonb_path_exists(p.datos, ''$.contenido.dias[*].meta.kcal ? (@ > 0)'')'];
  a constant text[] := array[
    'p.clase not in (''medida'', ''pausa'', ''despensa'', ''toma'', ''marca'', ''actividad'')',
    'p.clase not in (''marca'', ''actividad'', ''convocatoria'', ''referencia'', ''temporada'', ''ajuste'', ''autorizacion'', ''nota'', ''aplazada'',',
    '''inicial'', ''vitrina'', ''acuse'', ''actividad'') then',
    E'elsif _clase = ''marca'' then _datos := privado.con_visto(case when p.borrado then null else p.datos end, _datos, y.rol); -- suya o de su preparador: ya está comprobado\n  elsif _clase = ''toma'' then null;',
    E'_clase = ''medida'' and not p.borrado then _datos := privado.unir_medida(p.datos, _datos);\n    elsif _clase = ''actividad'' and not p.borrado then _datos := privado.unir_actividad(p.datos, _datos);',
    'and not jsonb_path_exists(p.datos, ''$.contenido.dias[*].meta.kcal ? (@ > 0)'') and not jsonb_path_exists(p.datos, ''$.contenido.otras[*].id'')'];
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  select array_agg(distinct m[1]) into suyas from regexp_matches(def, '''(\w+)''', 'g') m;
  if coalesce(cardinality(suyas), 0) < 27 then raise exception 'La lista de clases no es la esperada: revisar antes de aplicar'; end if;
  if not suyas @> nuevas then
    alter table public.registros drop constraint registros_clase_check;
    execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(k), ', ' order by k) from (select distinct unnest(suyas || nuevas) k) q) || '))';
  end if;
  f := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  if position('unir_actividad' in f) = 0 then
    for i in 1..cardinality(de) loop
      if (length(f) - length(replace(f, de[i], ''))) <> length(de[i]) then raise exception 'privado.aplicar ha cambiado: revisar el paso %', i; end if;
      f := replace(f, de[i], a[i]);
    end loop;
    execute f;
  end if;
end $deporte$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;

/* La variante elegida también se une por su hora, como el esfuerzo y la nota */
create or replace function privado.unir_sesion(a jsonb, b jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select privado.unir(a, b, '{fin,esfuerzo,nota,variante}') || jsonb_build_object(
    'inicio', least((a ->> 'inicio')::numeric, (b ->> 'inicio')::numeric),
    'series', coalesce((select jsonb_object_agg(k, case when x.value is null or (y.value ->> 'at')::numeric > (x.value ->> 'at')::numeric then y.value else x.value end)
      from jsonb_each(a -> 'series') x full join jsonb_each(b -> 'series') y using (key), lateral (select coalesce(x.key, y.key) k) q), '{}')) $$;

/* Lo apuntado en dos móviles se suma: cada dato gana por su hora y cada parcial por la suya */
create or replace function privado.unir_actividad(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := privado.unir(a, b, '{fin,variante,hora,no,inicio}'); c text; t jsonb; k text; p jsonb;
begin
  for c, t in select * from jsonb_each(coalesce(b -> 'm', '{}')) loop
    if left(c, 2) = 'v:' and (t #>> '{}')::numeric > coalesce((a #>> array['m', c])::numeric, 0) then
      k := substr(c, 3);
      r := jsonb_set(r, '{v}', case when b -> 'v' ? k then coalesce(r -> 'v', '{}') || jsonb_build_object(k, b -> 'v' -> k) else coalesce(r -> 'v', '{}') - k end);
      r := jsonb_set(r, '{m}', coalesce(r -> 'm', '{}') || jsonb_build_object(c, t));
    end if;
  end loop;
  for k, p in select * from jsonb_each(coalesce(b -> 'parciales', '{}')) loop
    if not coalesce(r -> 'parciales', '{}') ? k or coalesce((p ->> 'at')::numeric, 0) > coalesce((r #>> array['parciales', k, 'at'])::numeric, 0) then
      r := jsonb_set(r, '{parciales}', coalesce(r -> 'parciales', '{}') || jsonb_build_object(k, p));
    end if;
  end loop;
  return r;
end $$;

/* Quien da por buena una marca es el preparador. Si el atleta la corrige, vuelve a quedar por revisar. */
create or replace function privado.con_visto(previa jsonb, m jsonb, rol text) returns jsonb language sql immutable set search_path = '' as $$
  select case when rol = 'preparador' then m
    when previa ? 'visto' and not exists (select 1 from unnest(array['valor', 'apto', 'valida', 'clase', 'fecha', 'pruebaId']) k where previa -> k is distinct from m -> k) then (m - 'visto') || jsonb_build_object('visto', previa -> 'visto')
    else m - 'visto' end $$;
revoke execute on function privado.unir_actividad(jsonb, jsonb), privado.con_visto(jsonb, jsonb, text), privado.unir_sesion(jsonb, jsonb) from public, anon, authenticated;

/* Lo que ninguna escritura se puede saltar. Molestias, fatiga y autorizaciones son datos de salud: piden el permiso que lo explica. */
create or replace function privado.vigila_deporte() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.borrado then return new; end if;
  if length(new.datos::text) > 150000 then raise exception 'Datos no válidos'; end if;
  if new.clase in ('actividad', 'marca') and coalesce(new.datos ->> 'fecha', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'Datos no válidos'; end if;
  if new.clase = 'autorizacion' and privado.permiso(new.atleta_id) < 4 then raise exception 'Falta aceptar el permiso ampliado para guardar autorizaciones'; end if;
  if new.clase = 'actividad' and privado.permiso(new.atleta_id) < 4 and new.datos -> 'v' ?| array['fatiga', 'piernas', 'fcm', 'fcx', 'sensaciones', 'nota'] then raise exception 'Falta aceptar el permiso ampliado para apuntar pulso y sensaciones'; end if;
  -- Una marca apunta a una prueba de esta misma persona: las de dos convocatorias no se mezclan
  if new.clase = 'marca' and not exists (select 1 from public.registros c where c.atleta_id = new.atleta_id and c.clase = 'convocatoria' and not c.borrado and c.id = new.datos ->> 'convocatoriaId' and jsonb_path_exists(c.datos, '$.pruebas[*] ? (@.id == $p)', jsonb_build_object('p', new.datos -> 'pruebaId'))) then raise exception 'Esa prueba ya no está en la convocatoria'; end if;
  return new;
end $$;
revoke execute on function privado.vigila_deporte() from public, anon, authenticated;
drop trigger if exists vigila_deporte on public.registros;
create trigger vigila_deporte before insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('actividad', 'marca', 'convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion')) execute function privado.vigila_deporte();

/* Un aviso al atleta cuando le cambian un día o revisan su marca, y al preparador cuando llega un ensayo completo */
create or replace function privado.avisa_deporte() returns trigger language plpgsql security definer set search_path = '' as $$
declare prep uuid;
begin
  if new.borrado or new.at < (extract(epoch from now()) - 86400) * 1000 then return new; end if;
  select preparador_id into prep from public.perfiles where id = new.atleta_id;
  if new.clase = 'ajuste' and tg_op = 'INSERT' then perform privado.avisa(new.atleta_id, 'ajuste', 'Un cambio en tu semana', privado.nombre_corto(prep) || ' ha cambiado una sesión.', '/hoy');
  elsif new.clase = 'marca' and new.autor = new.atleta_id and tg_op = 'INSERT' and new.datos ->> 'clase' = 'ensayo' then perform privado.avisa(prep, 'marca-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Ha apuntado un ensayo completo.', '/equipo/' || new.atleta_id || '/pruebas');
  elsif new.clase = 'marca' and new.autor <> new.atleta_id and new.datos ? 'visto' and tg_op = 'UPDATE' and not old.datos ? 'visto' then perform privado.avisa(new.atleta_id, 'marca', 'Tu marca, revisada', privado.nombre_corto(prep) || case when (new.datos #>> '{visto,valida}')::boolean then ' la da por buena.' else ' te cuenta por qué no vale.' end, '/pruebas'); end if;
  return new;
exception when others then return new;
end $$;
revoke execute on function privado.avisa_deporte() from public, anon, authenticated;
drop trigger if exists avisa_deporte on public.registros;
create trigger avisa_deporte after insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('marca', 'ajuste')) execute function privado.avisa_deporte();

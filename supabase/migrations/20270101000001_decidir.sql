-- Decidir y publicar de una vez. Una operación «lote» lleva varias juntas (plan, respuesta, decisión, mensaje, leídos) y se aplican todas o ninguna:
--   comprueba que lo que el preparador tenía delante sigue igual, y que el atleta no ha enviado nada nuevo mientras decidía;
--   si se envía dos veces (doble toque, corte de red después de guardar), la segunda no hace nada.
-- Además, dos clases nuevas que solo ve el preparador y que no son de nadie en concreto: regla (sus reglas) y flujo (sus avisos preparados).
-- Solo añade. No toca ninguna fila y se puede repetir. Vuelta atrás: supabase/reversion/20270101_decidir.sql
create table if not exists privado.lotes (op uuid primary key, atleta_id uuid not null references public.perfiles (id) on delete cascade, hecho timestamptz not null default now());
create index if not exists lotes_atleta on privado.lotes (atleta_id);
alter table privado.lotes enable row level security;
revoke all on privado.lotes from public, anon, authenticated;

create or replace function privado.aplicar_lote(op jsonb, y public.perfiles) returns void language plpgsql security definer set search_path = '' as $$
declare _op uuid := (op ->> 'opId')::uuid; _atleta uuid := nullif(op ->> 'atletaId', '')::uuid; _visto bigint := coalesce((op ->> 'visto')::bigint, 0); q jsonb; p public.registros;
begin
  if y.rol <> 'preparador' then raise exception 'Solo el preparador puede decidir'; end if;
  if _atleta is null or not exists (select 1 from public.perfiles where id = _atleta and preparador_id = y.id) then raise exception 'Sin permiso sobre este atleta'; end if;
  if jsonb_typeof(op -> 'ops') is distinct from 'array' or jsonb_array_length(op -> 'ops') not between 1 and 20 then raise exception 'Envío no válido'; end if;
  if exists (select 1 from privado.lotes where lotes.op = _op) then return; end if; -- ya se hizo: repetirlo no cambia nada
  -- lo que tenía delante tiene que seguir igual
  for q in select * from jsonb_array_elements(coalesce(op -> 'si', '[]')) loop
    select * into p from public.registros r where r.espacio = _atleta and r.id = q ->> 'id' for update;
    if (q ->> 'at') is null then if p.id is not null and not p.borrado then raise exception 'Esto ya se ha decidido en otro dispositivo. Revísalo antes de aprobar.'; end if;
    elsif p.id is null or p.borrado or p.at <> (q ->> 'at')::bigint then raise exception 'Han cambiado sus datos o su plan mientras decidías. No se ha publicado nada: revisa la propuesta nueva.'; end if;
  end loop;
  if exists (select 1 from public.registros r where r.espacio = _atleta and r.seq > _visto and r.autor = _atleta and not r.borrado and (r.clase in ('revision', 'pausa', 'sesion', 'medida', 'actividad', 'marca') or (r.clase = 'dia' and r.datos ? 'molestia')))
    then raise exception 'Ha llegado algo nuevo suyo mientras decidías. No se ha publicado nada: revisa la propuesta nueva.'; end if;
  for q in select * from jsonb_array_elements(op -> 'ops') loop
    if q ->> 'tipo' = 'mensaje' then
      if coalesce(btrim(q ->> 'texto'), '') = '' or char_length(q ->> 'texto') > 4000 then raise exception 'El mensaje no es válido'; end if;
      insert into public.mensajes (id, atleta_id, autor_id, texto) values ((q ->> 'id')::uuid, _atleta, y.id, btrim(q ->> 'texto')) on conflict do nothing;
    elsif q ->> 'tipo' = 'leidos' then
      -- solo lo que ha visto: lo que llegue después sigue sin leer
      update public.mensajes set leido = now() where atleta_id = _atleta and autor_id <> y.id and leido is null and creado <= (q ->> 'hasta')::timestamptz;
    elsif q ->> 'tipo' in ('guardar', 'aprobar', 'descartar', 'borrar') then
      if (q ->> 'atletaId')::uuid is distinct from _atleta then raise exception 'Una decisión es de una sola persona'; end if;
      perform privado.aplicar(q, y);
    else raise exception 'Operación desconocida'; end if;
  end loop;
  insert into privado.lotes (op, atleta_id) values (_op, _atleta);
end $$;
revoke execute on function privado.aplicar_lote(jsonb, public.perfiles) from public, anon, authenticated;

do $decidir$
declare def text; f text; suyas text[]; otra text; nuevas constant text[] := array['regla', 'flujo'];
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  select array_agg(distinct m[1]) into suyas from regexp_matches(def, '''(\w+)''', 'g') m;
  if coalesce(cardinality(suyas), 0) < 34 then raise exception 'La lista de clases no es la esperada: revisar antes de aplicar'; end if;
  if not suyas @> nuevas then
    alter table public.registros drop constraint registros_clase_check;
    execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(k), ', ' order by k) from (select distinct unnest(suyas || nuevas) k) q) || '))';
  end if;

  -- la que dice qué clases no son de nadie en concreto
  select conname, pg_get_constraintdef(oid) into otra, def from pg_constraint where conrelid = 'public.registros'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%plantilla%' and pg_get_constraintdef(oid) like '%atleta_id IS NULL%' and conname <> 'registros_clase_check';
  if otra is null then raise exception 'No está la restricción de lo común: revisar antes de aplicar'; end if;
  if position('regla' in def) = 0 then
    execute format('alter table public.registros drop constraint %I', otra); execute format('alter table public.registros add constraint %I check ((clase in (''ejercicio'', ''alimento'', ''video'', ''plantilla'', ''regla'', ''flujo'')) = (atleta_id is null))', otra);
  end if;

  f := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  if position('aplicar_lote' in f) = 0 then
    if (length(f) - length(replace(f, E'begin\n  if _atleta is not null then', ''))) <> length(E'begin\n  if _atleta is not null then') or position('(_clase in (''ejercicio'', ''alimento'', ''video'', ''plantilla''))' in f) = 0 or position('''nota'', ''aplazada'', ''ejercicio''' in f) = 0 then raise exception 'privado.aplicar ha cambiado: revisar a mano'; end if;
    f := replace(f, E'begin\n  if _atleta is not null then', E'begin\n  if _tipo = ''lote'' then\n    if not privado.consiente(_atleta) then raise exception ''Falta el consentimiento del cliente''; end if;\n    perform privado.aplicar_lote(op, y); return;\n  end if;\n  if _atleta is not null then');
    f := replace(f, '(_clase in (''ejercicio'', ''alimento'', ''video'', ''plantilla''))', '(_clase in (''ejercicio'', ''alimento'', ''video'', ''plantilla'', ''regla'', ''flujo''))');
    f := replace(f, '''nota'', ''aplazada'', ''ejercicio''', '''regla'', ''flujo'', ''nota'', ''aplazada'', ''ejercicio''');
    execute f;
  end if;

  -- lo suyo no se enseña a los atletas: ni al leer la tabla ni al sincronizar
  f := pg_get_functiondef('privado.visible(uuid, uuid, text, jsonb)'::regprocedure);
  if position('regla' in f) = 0 then
    if position('clase <> ''plantilla''' in f) = 0 then raise exception 'privado.visible ha cambiado: revisar a mano'; end if;
    execute replace(f, 'clase <> ''plantilla''', 'clase not in (''plantilla'', ''regla'', ''flujo'')');
  end if;
  f := pg_get_functiondef('public.sincronizar(bigint, jsonb)'::regprocedure);
  if position('regla' in f) = 0 then
    if position('r.clase <> ''plantilla''' in f) = 0 then raise exception 'sincronizar ha cambiado: revisar a mano'; end if;
    execute replace(f, 'r.clase <> ''plantilla''', 'r.clase not in (''plantilla'', ''regla'', ''flujo'')');
  end if;
  -- si un lote se rechaza, el dispositivo tiene que volver a lo que hay de cada cosa que llevaba dentro
  f := pg_get_functiondef('privado.lo_que_hay(jsonb, uuid)'::regprocedure);
  if position('ops' in f) = 0 then
    execute replace(f, E'begin\n  select * into r', E'begin\n  if op ->> ''tipo'' = ''lote'' then return (select jsonb_agg(jsonb_build_object(''id'', q ->> ''id'', ''hay'', privado.lo_que_hay(q || jsonb_build_object(''atletaId'', op ->> ''atletaId''), org))) from jsonb_array_elements((op -> ''ops'') || coalesce(op -> ''si'', ''[]'')) q where q ? ''id'' and coalesce(q ->> ''tipo'', '''') <> ''mensaje''); end if;\n  select * into r');
  end if;
end $decidir$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;

/* Lo del preparador no lleva datos de nadie: solo sus reglas y sus textos */
create or replace function privado.vigila_regla() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.borrado then return new; end if;
  if new.atleta_id is not null or length(new.datos::text) > 8000 then raise exception 'Datos no válidos'; end if;
  return new;
end $$;
revoke execute on function privado.vigila_regla() from public, anon, authenticated;
drop trigger if exists vigila_regla on public.registros;
create trigger vigila_regla before insert or update on public.registros for each row when (new.clase in ('regla', 'flujo')) execute function privado.vigila_regla();

-- ——— Avisos administrativos que salen solos ———
-- Solo los que el preparador ha encendido Y autorizado uno a uno, y solo cuatro clases: cuestionario, revisión, falta de registros y seguimiento de un cambio.
-- Dinero, renovaciones y vencimientos nunca salen solos: se preparan en su cola. Cada aviso sale una vez, en su horario, y nunca en una pausa ni dos el mismo día.
create table if not exists privado.flujos_enviados (perfil_id uuid not null references public.perfiles (id) on delete cascade, que text not null, clave text not null, mensaje uuid not null, hecho timestamptz not null default now(), primary key (perfil_id, que, clave));
alter table privado.flujos_enviados enable row level security;
revoke all on privado.flujos_enviados from public, anon, authenticated;

/* Qué toca de esa clase a esa persona ese día: la clave de lo que se avisa, o null. La misma clave no se avisa dos veces. */
create or replace function privado.toca_flujo(_quien uuid, _que text, _dias int, _hoy date) returns text language plpgsql stable security definer set search_path = '' as $$
declare ficha jsonb; plan_desde date; f date; l date; n int; que_plan_id text;
begin
  select datos into ficha from public.registros where espacio = _quien and clase = 'atleta' and not borrado limit 1;
  if ficha is null or ficha -> 'activo' = 'false'::jsonb then return null; end if;
  if exists (select 1 from public.registros p where p.espacio = _quien and p.clase = 'pausa' and not p.borrado and (p.datos ->> 'desde')::date <= _hoy and (p.datos ->> 'hasta')::date >= _hoy) then return null; end if;
  select min((datos ->> 'aprobado')::timestamptz)::date into plan_desde from public.registros where espacio = _quien and clase = 'plan' and not borrado and datos ? 'aprobado';
  if _que = 'cuestionario' then
    if exists (select 1 from public.registros where espacio = _quien and clase = 'inicial' and not borrado and datos ? 'enviada') or plan_desde is not null then return null; end if;
    f := (ficha ->> 'alta')::date; return case when _hoy - f >= greatest(_dias, 1) and _hoy - f < 30 then f::text end;
  elsif _que = 'revision' then
    if plan_desde is null then return null; end if;
    n := coalesce((ficha ->> 'diaRevision')::int, 7); l := date_trunc('week', _hoy - _dias)::date; if extract(isodow from _hoy - _dias) < n then l := l - 7; end if;
    if l < date_trunc('week', plan_desde)::date or _hoy - (l + n - 1) > 6 or exists (select 1 from public.registros where espacio = _quien and clase = 'revision' and not borrado and datos ->> 'semana' = l::text) then return null; end if;
    select count(*) into n from generate_series(l, l + 6, interval '1 day') d where exists (select 1 from public.registros p where p.espacio = _quien and p.clase = 'pausa' and not p.borrado and (p.datos ->> 'desde')::date <= d and (p.datos ->> 'hasta')::date >= d);
    return case when n <= 3 then l::text end;
  elsif _que = 'registros' then
    if plan_desde is null then return null; end if;
    select greatest(plan_desde, max((datos ->> 'fecha')::date)) into f from public.registros where espacio = _quien and clase in ('dia', 'sesion', 'actividad') and not borrado and datos ->> 'fecha' ~ '^\d{4}-\d\d-\d\d$';
    return case when _hoy - f >= greatest(_dias, 2) and _hoy - f <= 21 then f::text end;
  elsif _que = 'tras' then
    -- el último plan aprobado que cambia a otro: el primero no es un ajuste
    select id, (datos ->> 'aprobado')::timestamptz::date into que_plan_id, f from public.registros where espacio = _quien and clase = 'plan' and not borrado and datos ->> 'estado' = 'activo' and datos ->> 'basadoEn' is not null order by datos ->> 'aprobado' desc limit 1;
    return case when _hoy - f = greatest(_dias, 1) then que_plan_id end;
  end if;
  return null;
end $$;
create or replace function privado.enviar_flujos(_ahora timestamptz default now()) returns integer language plpgsql security definer set search_path = '' as $$
declare q record; p record; l timestamp := _ahora at time zone 'Europe/Madrid'; k text; m uuid; van int := 0;
begin
  for q in select espacio, datos from public.registros where clase = 'flujo' and not borrado and atleta_id is null and datos -> 'activo' = 'true'::jsonb and datos -> 'solo' = 'true'::jsonb and datos ? 'autorizado' and datos ->> 'que' in ('cuestionario', 'revision', 'registros', 'tras') and btrim(coalesce(datos ->> 'texto', '')) <> '' and l::time between (datos ->> 'desde')::time and (datos ->> 'hasta')::time loop
    for p in select id, nombre from public.perfiles where preparador_id = q.espacio and rol = 'atleta' and privado.consiente(id) loop
      begin
        -- como mucho un aviso automático al día, y ninguno si ya se han escrito hoy
        if exists (select 1 from privado.flujos_enviados e where e.perfil_id = p.id and e.hecho > _ahora - interval '20 hours') or exists (select 1 from public.mensajes s where s.atleta_id = p.id and s.autor_id = q.espacio and s.creado > _ahora - interval '20 hours') then continue; end if;
        k := privado.toca_flujo(p.id, q.datos ->> 'que', coalesce((q.datos ->> 'dias')::int, 1), l::date); if k is null then continue; end if;
        m := gen_random_uuid(); insert into privado.flujos_enviados (perfil_id, que, clave, mensaje, hecho) values (p.id, q.datos ->> 'que', k, m, _ahora) on conflict do nothing; if not found then continue; end if;
        insert into public.mensajes (id, atleta_id, autor_id, texto) values (m, p.id, q.espacio, left(replace(q.datos ->> 'texto', '{nombre}', split_part(p.nombre, ' ', 1)), 4000)); van := van + 1;
      exception when others then null; -- el fallo de uno no deja sin aviso a los demás
      end;
    end loop;
  end loop;
  return van;
end $$;
revoke execute on function privado.toca_flujo(uuid, text, int, date), privado.enviar_flujos(timestamptz) from public, anon, authenticated;
select cron.schedule('flujos-del-preparador', '7,37 * * * *', 'select privado.enviar_flujos()');

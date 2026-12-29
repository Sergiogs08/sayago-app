-- Coaching Studio: series de técnica, correcciones, indicaciones, pasaporte y revisiones narradas. Solo añade: lo que había sigue igual.
-- Las listas compartidas se amplían en vez de reescribirse: así no se pierde lo que haya añadido otra migración antes que esta.
do $$ declare suyas text[]; begin
  select array_agg(distinct m[1]) into suyas from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''(\w+)''', 'g') m where c.conrelid = 'public.registros'::regclass and c.conname = 'registros_clase_check';
  if coalesce(cardinality(suyas), 0) < 20 then raise exception 'No encuentro la lista de clases'; end if;
  alter table public.registros drop constraint registros_clase_check;
  -- Una a una y con su ::text, como las escribe Postgres: hay migraciones que buscan un nombre dentro de la lista
  execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(k), ', ') from unnest(suyas || array['toma', 'correccion', 'acuse', 'evaluacion', 'pasaporte', 'eco', 'cine']) k) || '))';
end $$;

-- Archivos: uno por carpeta de atleta. Sin regla de cambio a propósito: un original subido no se puede reescribir, solo borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('tecnica', 'tecnica', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'audio/mp4', 'audio/webm']) on conflict (id) do nothing;
create policy "técnica mía, de mi cliente o voz de mi preparador" on storage.objects for select to authenticated
  using (bucket_id = 'tecnica' and (privado.carpeta(name) = (select auth.uid()) or privado.accede(privado.carpeta(name)) or privado.carpeta(name) = (select privado.mi_preparador())));
create policy "subo técnica" on storage.objects for insert to authenticated
  with check (bucket_id = 'tecnica' and ((privado.accede(privado.carpeta(name)) and privado.permiso(privado.carpeta(name)) >= 6)
    or (privado.carpeta(name) = (select auth.uid()) and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.rol = 'preparador'))));
create policy "borro técnica" on storage.objects for delete to authenticated
  using (bucket_id = 'tecnica' and (privado.carpeta(name) = (select auth.uid()) or privado.es_mi_cliente(privado.carpeta(name))));

-- Quién puede guardar y borrar cada cosa: se añaden las clases nuevas a la función que ya había
do $$ declare f text := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure); n text;
  de text[] := array[
    '(y\.rol <> ''preparador'' and p\.clase not in \([^)]*)\)', '(or p\.clase not in \(''nota''[^)]*)\)', '(elsif _clase in \(''sesion''[^)]*)\)', '(elsif y\.rol <> ''preparador'' then raise exception ''Solo el preparador puede cambiar esto'')'];
  a text[] := array['\1, ''toma'')', '\1, ''toma'', ''correccion'', ''evaluacion'', ''eco'', ''cine'')', '\1, ''acuse'')', E'elsif _clase = ''toma'' then null; -- suya o de su preparador: ya está comprobado. El resto lo mira privado.vigila_estudio\n  \\1'];
begin
  for i in 1..4 loop n := regexp_replace(f, de[i], a[i]); if n = f then raise exception 'privado.aplicar ha cambiado: revisar el paso %', i; end if; f := n; end loop;
  execute f;
end $$;

/* Lo que ninguna escritura del estudio puede saltarse, venga por donde venga: permiso ampliado, archivos de su carpeta y original intacto */
create function privado.vigila_estudio() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.borrado then return new; end if;
  if new.clase <> 'acuse' and privado.permiso(new.atleta_id) < 6 then raise exception 'Falta aceptar el permiso de los vídeos de técnica'; end if;
  if new.clase = 'toma' then
    if privado.carpeta(new.datos #>> '{archivo,ruta}') is distinct from new.atleta_id then raise exception 'El vídeo no es de este atleta'; end if;
    if tg_op = 'UPDATE' and not old.borrado and old.datos #>> '{archivo,ruta}' is distinct from new.datos #>> '{archivo,ruta}' then raise exception 'El vídeo original no se puede sustituir'; end if;
    return new;
  end if;
  -- Una corrección no puede apuntar al vídeo de otra persona, ni a uno que no existe
  if new.clase in ('correccion', 'evaluacion') and not exists (select 1 from public.registros t where t.espacio = new.espacio and t.id = new.datos ->> 'tomaId' and t.clase = 'toma') then raise exception 'Ese vídeo ya no existe'; end if;
  if new.clase in ('correccion', 'cine') and coalesce(new.datos ->> 'estado', '') not in ('borrador', 'enviada', 'cerrada') then raise exception 'Datos no válidos'; end if;
  if exists (select 1 from jsonb_path_query(new.datos, '$.**.ruta ? (@.type() == "string")') r where privado.carpeta(r #>> '{}') is null or privado.carpeta(r #>> '{}') not in (new.atleta_id, new.autor)) then raise exception 'Un archivo no es de este atleta'; end if;
  return new;
end $$;
revoke all on function privado.vigila_estudio() from public, anon, authenticated;
create trigger vigila_estudio before insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('toma', 'correccion', 'evaluacion', 'pasaporte', 'eco', 'cine', 'acuse')) execute function privado.vigila_estudio();

create or replace function privado.visible(espacio uuid, atleta uuid, clase text, datos jsonb)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when atleta is null then espacio = privado.mi_preparador() and (clase <> 'plantilla' or espacio = (select auth.uid()))
    when not privado.accede(atleta) then false
    when atleta <> (select auth.uid()) then true -- su preparador
    when clase in ('nota', 'aplazada') then false
    when clase = 'plan' then datos ->> 'estado' in ('activo', 'anterior')
    when clase in ('correccion', 'cine') then datos ->> 'estado' <> 'borrador' and datos ? 'lista'
    else true end $function$;

create or replace function public.sincronizar(desde bigint, operaciones jsonb DEFAULT '[]'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare y public.perfiles := privado.yo(); org uuid; op jsonb; mal jsonb := '[]'; res jsonb; fin bigint; n int; tope constant int := 800; tocados uuid[] := '{}'; mios uuid[];
begin
  if y.id is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if jsonb_typeof(operaciones) <> 'array' or jsonb_array_length(operaciones) > 200 then raise exception 'Envío no válido'; end if;
  org := coalesce(y.preparador_id, y.id);
  -- Ordena los cambios de un mismo equipo. Quien solo lee espera a quien escribe, pero no a los demás que leen.
  if jsonb_array_length(operaciones) = 0 then perform pg_advisory_xact_lock_shared(hashtextextended(org::text, 7)); else perform pg_advisory_xact_lock(hashtextextended(org::text, 7)); end if;
  for op in select * from jsonb_array_elements(operaciones) loop
    begin
      perform privado.aplicar(op, y);
      tocados := tocados || coalesce(nullif(op ->> 'atletaId', '')::uuid, org);
    exception when others then
      mal := mal || jsonb_build_object('opId', op ->> 'opId', 'id', op ->> 'id', 'motivo', case when sqlstate = 'P0001' then sqlerrm else 'El dato no es válido' end, 'hay', privado.lo_que_hay(op, org));
    end;
  end loop;
  if cardinality(tocados) > 0 then
    if y.rol = 'atleta' then update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = org;
    else update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = any (tocados) or (org = any (tocados) and perfil_id in (select id from public.perfiles where preparador_id = org)); end if;
  end if;
  mios := array(select privado.mis_atletas());
  -- De cada persona, como mucho `tope` filas por el índice (espacio, seq); después, las `tope` primeras de todas.
  with k as (
    select q.espacio, q.id, q.seq from (select distinct e from unnest(mios || org) e) s cross join lateral (
      select r.espacio, r.id, r.seq from public.registros r where r.espacio = s.e and r.seq > desde
        and case when r.atleta_id is null then r.espacio = org and (r.clase <> 'plantilla' or org = y.id)
          when not r.atleta_id = any (mios) then false when r.atleta_id <> y.id then true when r.clase in ('nota', 'aplazada') then false
          when r.clase = 'plan' then r.datos ->> 'estado' in ('activo', 'anterior') when r.clase in ('correccion', 'cine') then r.datos ->> 'estado' <> 'borrador' and r.datos ? 'lista' else true end
      order by r.seq limit tope) q order by q.seq limit tope)
  select coalesce(jsonb_agg(privado.fila(r) order by k.seq), '[]'), max(k.seq), count(*) into res, fin, n from k join public.registros r on r.espacio = k.espacio and r.id = k.id;
  return jsonb_build_object('cambios', res, 'seq', coalesce(fin, desde), 'mas', n = tope, 'rechazadas', mal,
    'atletas', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nombre', f.nombre, 'consiente', privado.consiente(f.id), 'permiso', privado.permiso(f.id))), '[]') from public.perfiles f where f.preparador_id = y.id or (f.id = y.id and f.rol = 'atleta')));
end $function$;

-- Avisos del estudio, en su propio disparador: los de antes no se tocan. Se avisa cuando el archivo ya ha llegado, no cuando se graba.
create function privado.avisa_estudio() returns trigger language plpgsql security definer set search_path = '' as $$
declare prep uuid; antes jsonb := case when tg_op = 'UPDATE' then old.datos end;
begin
  -- lo que llega tarde o de una copia restaurada no es novedad
  if new.borrado or new.at < (extract(epoch from now()) - 86400) * 1000 then return new; end if;
  select preparador_id into prep from public.perfiles where id = new.atleta_id;
  if new.clase = 'toma' and new.autor = new.atleta_id and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(prep, 'toma-' || new.atleta_id, privado.nombre_corto(new.atleta_id), case when new.datos ? 'de' then 'Ha vuelto a grabar lo que le corregiste.' else 'Te ha mandado una serie.' end, '/equipo/' || new.atleta_id || '/tecnica');
  elsif new.clase = 'correccion' and new.datos ? 'lista' and new.datos ->> 'estado' = 'enviada' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'correccion', 'Tienes una corrección', privado.nombre_corto(prep) || ' ha revisado tu serie.', '/correccion/' || new.id);
  elsif new.clase = 'evaluacion' and tg_op = 'INSERT' and new.datos ? 'correccionId' then perform privado.avisa(new.atleta_id, 'correccion', case new.datos ->> 'veredicto' when 'conseguida' then 'Corrección conseguida' else 'Tu nueva grabación' end, privado.nombre_corto(prep) || case new.datos ->> 'veredicto' when 'conseguida' then ' la da por buena.' else ' ya la ha visto.' end, '/tecnica/' || (new.datos ->> 'ejercicioId'));
  elsif new.clase = 'eco' and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'eco', 'Una indicación para ti', privado.nombre_corto(prep) || ' te la recordará en el ejercicio.', '/tecnica/' || (new.datos ->> 'ejercicioId'));
  elsif new.clase = 'cine' and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'cine', 'Tu revisión en vídeo', privado.nombre_corto(prep) || ' te cuenta cómo vas.', '/cine/' || new.id);
  elsif new.clase = 'acuse' and new.datos ->> 'respuesta' = 'duda' and antes ->> 'respuesta' is distinct from 'duda' then perform privado.avisa(prep, 'duda-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Tiene una duda con tu corrección.', '/equipo/' || new.atleta_id || '/tecnica');
  end if;
  return new;
exception when others then return new;
end $$;
revoke all on function privado.avisa_estudio() from public, anon, authenticated;
create trigger aviso_estudio after insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('toma', 'correccion', 'evaluacion', 'eco', 'cine', 'acuse')) execute function privado.avisa_estudio();

create or replace function public.exportar_cliente(atleta uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare soy boolean := atleta = auth.uid();
begin
  if not (soy or privado.es_mi_cliente(atleta)) then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if not soy and not privado.consiente(atleta) then raise exception 'El cliente ha retirado su consentimiento'; end if;
  insert into public.auditoria (preparador_id, quien, accion, detalle) select preparador_id, auth.uid(), 'Exportación de datos', nombre from public.perfiles where id = atleta;
  return jsonb_build_object('formato', 'sayago-1', 'exportado', now(), 'perfil', (select to_jsonb(p) from public.perfiles p where p.id = atleta),
    'consentimientos', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.consentimientos c where c.perfil_id = atleta),
    -- El cliente recibe todo lo suyo, también las notas sobre él; los borradores no aprobados no
    'registros', (select coalesce(jsonb_agg(to_jsonb(r) order by r.seq), '[]') from public.registros r where r.atleta_id = atleta and not (soy and r.clase in ('plan', 'correccion', 'cine') and r.datos ->> 'estado' in ('borrador', 'descartado'))),
    'mensajes', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from public.mensajes m where m.atleta_id = atleta));
end $function$;

-- Cuánto ocupa cada cliente: el plan gratuito da 1 GB para todos
create function public.uso_estudio() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return (select coalesce(jsonb_object_agg(q.carpeta, q.bytes), '{}') from (
    select split_part(o.name, '/', 1) carpeta, sum(coalesce((o.metadata ->> 'size')::bigint, 0)) bytes from storage.objects o
      where o.bucket_id in ('tecnica', 'envios', 'fotos', 'videos') and split_part(o.name, '/', 1) in (select id::text from public.perfiles where id = y.id or preparador_id = y.id) group by 1) q);
end $$;
revoke all on function public.uso_estudio() from public, anon;
grant execute on function public.uso_estudio() to authenticated;

-- Echo recuerda: una corrección que nadie abre, o que se vio y no se ha vuelto a grabar. Y al preparador, lo que lleva más de un día esperando.
create table privado.recordatorios_tecnica (perfil_id uuid primary key references public.perfiles (id) on delete cascade, ultimo date not null);
alter table privado.recordatorios_tecnica enable row level security;
create function privado.recordar_tecnica(_ahora timestamptz default now()) returns int language plpgsql security definer set search_path = '' as $$
declare p record; t text; van int := 0; hoy date := (_ahora at time zone 'Europe/Madrid')::date;
begin
  for p in select f.id, f.rol, f.preparador_id from public.perfiles f left join privado.recordatorios q on q.perfil_id = f.id left join privado.recordatorios_tecnica r on r.perfil_id = f.id
    where coalesce(q.activo, true) and exists (select 1 from privado.moviles m where m.perfil_id = f.id) and (r.ultimo is null or r.ultimo <= hoy - 3)
  loop
    begin
      t := null;
      if p.rol = 'atleta' then
        if privado.permiso(p.id) < 6 or exists (select 1 from public.registros z where z.atleta_id = p.id and z.clase = 'pausa' and not z.borrado and hoy::text between z.datos ->> 'desde' and z.datos ->> 'hasta') then continue; end if;
        with r as (select id, clase, datos from public.registros where atleta_id = p.id and not borrado and clase in ('correccion', 'acuse', 'toma', 'evaluacion')),
        c as (select c.id, (c.datos ->> 'lista')::timestamptz lista, exists (select 1 from r a where a.clase = 'acuse' and a.datos ->> 'sobre' = c.id) vista,
            (select max((e.datos ->> 'at')::timestamptz) from r e where e.clase = 'evaluacion' and e.datos ->> 'correccionId' = c.id) valorada,
            (select max((g.datos ->> 'creada')::timestamptz) from r g where g.clase = 'toma' and g.datos ->> 'de' = c.id) grabada
          from r c where c.clase = 'correccion' and c.datos ->> 'estado' = 'enviada' and c.datos ? 'lista'
            and not exists (select 1 from r e where e.clase = 'evaluacion' and e.datos ->> 'correccionId' = c.id and e.datos ->> 'veredicto' = 'conseguida')
            and not exists (select 1 from r s where s.clase = 'correccion' and s.datos ->> 'sigue' = c.id and s.datos ? 'lista'))
        select case when bool_or(not vista and grabada is null and lista < _ahora - interval '2 days') then 'Tienes una corrección sin ver.'
          when bool_or(greatest(lista, valorada) < _ahora - interval '7 days' and (grabada is null or grabada < valorada)) then 'Queda pendiente volver a grabar lo que te corrigió.' end into t from c;
        if t is not null then perform privado.avisa(p.id, 'correccion', 'Tu técnica', t, '/tecnica'); end if;
      else
        select case when count(*) > 0 then case count(*) when 1 then 'Hay una serie esperando tu corrección.' else 'Hay ' || count(*) || ' series esperando tu corrección.' end end into t
          from public.registros g join public.perfiles f on f.id = g.atleta_id and f.preparador_id = p.id
          where g.clase = 'toma' and not g.borrado and g.autor = g.atleta_id and (g.datos ->> 'lista')::timestamptz < _ahora - interval '1 day' and not g.datos ? 'sinVideo'
            and not exists (select 1 from public.registros e where e.atleta_id = g.atleta_id and not e.borrado and (e.clase = 'evaluacion' or (e.clase = 'correccion' and e.datos ->> 'estado' <> 'borrador')) and g.id in (e.datos ->> 'tomaId', e.datos ->> 'con'));
        if t is not null then perform privado.avisa(p.id, 'pendiente-tecnica', 'Coaching Studio', t, '/estudio'); end if;
      end if;
      if t is not null then insert into privado.recordatorios_tecnica values (p.id, hoy) on conflict (perfil_id) do update set ultimo = excluded.ultimo; van := van + 1; end if;
    exception when others then null; -- el fallo de uno no deja sin aviso a los demás
    end;
  end loop;
  return van;
end $$;
revoke all on function privado.recordar_tecnica(timestamptz) from public, anon, authenticated;
select cron.schedule('recuerda-la-tecnica', '10 16 * * *', 'select privado.recordar_tecnica()');

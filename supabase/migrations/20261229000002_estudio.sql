-- Coaching Studio: series de técnica, correcciones, indicaciones, pasaporte y revisiones narradas. Solo añade: lo que había sigue igual.
-- Va después de la de Arena (000001) y conserva lo suyo: las dos reescriben la lista de clases, privado.aplicar, privado.al_registrar y su disparador.
alter table public.registros drop constraint registros_clase_check;
alter table public.registros add constraint registros_clase_check check (clase in ('atleta','plan','sesion','dia','revision','respuesta','nota','aplazada','ejercicio','alimento','tarea','cumplida','objetivo','video','medida','inicial','plantilla','pausa','despensa','excepcion','reconocimiento','vitrina','toma','correccion','acuse','evaluacion','pasaporte','eco','cine'));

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

create or replace function privado.aplicar(op jsonb, y perfiles)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  _tipo text := op ->> 'tipo'; _id text := op ->> 'id'; _clase text; _at bigint := least((op ->> 'at')::bigint, (extract(epoch from clock_timestamp()) * 1000)::bigint + 60000);
  _atleta uuid := nullif(op ->> 'atletaId', '')::uuid; _esp uuid := coalesce(_atleta, coalesce(y.preparador_id, y.id)); _datos jsonb; p public.registros; v int;
begin
  if _atleta is not null then
    if not (_atleta = y.id or exists (select 1 from public.perfiles where id = _atleta and preparador_id = y.id)) then raise exception 'Sin permiso sobre este atleta'; end if;
    if not privado.consiente(_atleta) then raise exception 'Falta el consentimiento del cliente'; end if;
  end if;
  select * into p from public.registros where espacio = _esp and id = _id for update;

  if _tipo in ('aprobar', 'descartar') then
    if y.rol <> 'preparador' then raise exception 'Solo el preparador puede aprobar o descartar'; end if;
    if p.id is null or p.clase <> 'plan' or p.borrado then raise exception 'Ese borrador ya no existe'; end if;
    if p.datos ->> 'estado' = 'activo' and _tipo = 'aprobar' then return; end if;
    if p.datos ->> 'estado' <> 'borrador' then raise exception 'Solo se puede decidir sobre un borrador'; end if;
    if _tipo = 'descartar' then
      update public.registros set datos = datos || '{"estado":"descartado"}', at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id; return;
    end if;
    if char_length(btrim(p.datos ->> 'motivo')) < 8 then raise exception 'Escribe el motivo del cambio antes de aprobarlo'; end if;
    if not jsonb_path_exists(p.datos, '$.contenido.dias[*].**.items[*]') and not jsonb_path_exists(p.datos, '$.contenido.dias[*].meta.kcal ? (@ > 0)') then raise exception 'El plan está vacío: añade contenido antes de aprobarlo'; end if;
    select coalesce(max((datos ->> 'version')::int), 0) + 1 into v from public.registros where atleta_id = _atleta and clase = 'plan' and datos ->> 'tipo' = p.datos ->> 'tipo' and datos ->> 'estado' in ('activo', 'anterior');
    update public.registros set datos = datos || '{"estado":"anterior"}', at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where atleta_id = _atleta and clase = 'plan' and datos ->> 'tipo' = p.datos ->> 'tipo' and datos ->> 'estado' = 'activo';
    update public.registros set datos = datos || jsonb_build_object('estado', 'activo', 'version', v, 'aprobado', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id;
    return;
  end if;

  if _tipo = 'borrar' then
    if p.id is null then return; end if;
    if (y.rol <> 'preparador' and p.clase not in ('medida', 'pausa', 'despensa', 'toma')) or p.clase not in ('nota', 'aplazada', 'ejercicio', 'alimento', 'tarea', 'objetivo', 'video', 'medida', 'plantilla', 'pausa', 'despensa', 'excepcion', 'reconocimiento', 'toma', 'correccion', 'evaluacion', 'eco', 'cine') then raise exception 'No se puede borrar este dato'; end if;
    update public.registros set borrado = true, at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id; return;
  end if;
  if _tipo is distinct from 'guardar' then raise exception 'Operación desconocida'; end if;

  _clase := op ->> 'clase'; _datos := op -> 'datos';
  if jsonb_typeof(_datos) is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  if p.id is not null and p.clase <> _clase then raise exception 'El identificador pertenece a otro dato'; end if;
  if (_clase in ('ejercicio', 'alimento', 'video', 'plantilla')) <> (_atleta is null) then raise exception 'Destino incorrecto'; end if;
  if _clase = 'sesion' and y.rol = 'preparador' then
    -- Entrenos que trae de sus hojas: van marcados, exigen el permiso que lo explica y nunca tocan los que registró el atleta.
    if _datos -> 'traida' is distinct from 'true'::jsonb or (p.id is not null and p.datos -> 'traida' is distinct from 'true'::jsonb) then raise exception 'Solo el propio atleta puede registrar esto'; end if;
    if privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para traer entrenos'; end if;
  elsif _clase in ('sesion', 'revision', 'cumplida', 'inicial', 'vitrina', 'acuse') then
    if y.rol <> 'atleta' or y.id <> _atleta then raise exception 'Solo el propio atleta puede registrar esto'; end if;
    if _clase = 'inicial' and privado.permiso(_atleta) < 5 then raise exception 'Falta aceptar el permiso ampliado para el cuestionario'; end if;
    if _clase = 'sesion' and p.id is null then _datos := _datos - 'traida'; end if;
  elsif _clase in ('dia', 'medida') then
    -- Ya se ha comprobado que es él mismo o su preparador. Lo que no estaba en el permiso anterior exige haber aceptado el nuevo.
    if (_clase = 'medida' or y.rol = 'preparador' or _datos ?| array['agua', 'sueno', 'cardio', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta', 'entreno', 'nota']) and privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para medidas y diario'; end if;
    if _clase = 'dia' and y.rol = 'preparador' then _datos := privado.traido(_datos); end if;
    if _clase = 'dia' and not privado.comido_valido(_datos) then raise exception 'Hay algo apuntado con valores imposibles'; end if;
  elsif _clase = 'toma' then
    -- Ya se ha comprobado que es él o su preparador. El archivo tiene que ser de su carpeta y no se cambia por otro.
    if privado.permiso(_atleta) < 6 then raise exception 'Falta aceptar el permiso de los vídeos de técnica'; end if;
    if privado.carpeta(_datos #>> '{archivo,ruta}') is distinct from _atleta then raise exception 'El vídeo no es de este atleta'; end if;
    if p.id is not null and not p.borrado and p.datos #>> '{archivo,ruta}' is distinct from _datos #>> '{archivo,ruta}' then raise exception 'El vídeo original no se puede sustituir'; end if;
  elsif _clase = 'despensa' then
    -- Alimentos, comidas, recetas y favoritos del atleta. Ya se ha comprobado que es él o su preparador.
    if coalesce(_datos ->> 'tipo', '') not in ('alimento', 'comida', 'receta', 'favorito') then raise exception 'Datos no válidos'; end if;
  elsif _clase = 'pausa' then
    -- La apunta cualquiera de los dos. El motivo puede ser una lesión o una enfermedad: exige el permiso que lo explica.
    if privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para avisar de una pausa'; end if;
    if coalesce(_datos ->> 'desde', '') !~ '^\d{4}-\d\d-\d\d$' or coalesce(_datos ->> 'hasta', '') !~ '^\d{4}-\d\d-\d\d$' or (_datos ->> 'hasta')::date - (_datos ->> 'desde')::date not between 0 and 89 then raise exception 'Fechas de la pausa no válidas'; end if;
  elsif y.rol <> 'preparador' then raise exception 'Solo el preparador puede cambiar esto';
  elsif _clase in ('correccion', 'evaluacion', 'pasaporte', 'eco', 'cine') then
    if privado.permiso(_atleta) < 6 then raise exception 'Falta aceptar el permiso de los vídeos de técnica'; end if;
    -- Una corrección no puede apuntar al vídeo de otra persona, ni a uno que no existe
    if _clase in ('correccion', 'evaluacion') and not exists (select 1 from public.registros t where t.espacio = _esp and t.id = _datos ->> 'tomaId' and t.clase = 'toma') then raise exception 'Ese vídeo ya no existe'; end if;
    if _clase in ('correccion', 'cine') and coalesce(_datos ->> 'estado', '') not in ('borrador', 'enviada', 'cerrada') then raise exception 'Datos no válidos'; end if;
    if exists (select 1 from jsonb_path_query(_datos, '$.**.ruta ? (@.type() == "string")') r where privado.carpeta(r #>> '{}') is null or privado.carpeta(r #>> '{}') not in (_atleta, y.id)) then raise exception 'Un archivo no es de este atleta'; end if;
  end if;
  if _clase = 'vitrina' and (coalesce(_datos ->> 'tipo', '') not in ('estilo', 'leccion') or length(_datos::text) > 4000) then raise exception 'Datos no válidos'; end if;
  if _clase = 'reconocimiento' then
    -- La voz y la firma van dentro: caben unos 20 segundos. Se comprueba la forma porque se reproduce y se dibuja en el móvil de otra persona.
    if coalesce(_datos ->> 'tipo', '') not in ('medalla', 'maestria') or length(_datos::text) > 450000 or coalesce(_datos ->> 'fecha', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'Datos no válidos'; end if;
    if _datos ? 'audio' and coalesce(_datos ->> 'audio', '') !~ '^data:audio/(mp4|webm|ogg|mpeg)[;a-zA-Z0-9=.,_-]*;base64,' then raise exception 'Nota de voz no válida'; end if;
    if _datos ? 'firma' and coalesce(_datos ->> 'firma', '') !~ '^[MLQ0-9 .-]+$' then raise exception 'Firma no válida'; end if;
  end if;
  if _clase = 'atleta' and _id <> _atleta::text then raise exception 'Identificador de atleta incorrecto'; end if;
  if _clase = 'plan' then
    if _datos ->> 'estado' is distinct from 'borrador' then raise exception 'Los planes se guardan como borrador y se aprueban aparte'; end if;
    if p.id is not null and p.datos ->> 'estado' <> 'borrador' then raise exception 'Un plan aprobado no se modifica: crea un borrador nuevo'; end if;
  end if;
  if p.id is not null then
    if _clase = 'sesion' then _datos := privado.unir_sesion(p.datos, _datos);
    elsif _clase = 'dia' then _datos := privado.unir_dia(p.datos, _datos);
    elsif _clase = 'medida' and not p.borrado then _datos := privado.unir_medida(p.datos, _datos);
    elsif p.at > _at then return; end if;
  end if;
  insert into public.registros (espacio, id, clase, atleta_id, datos, at, autor) values (_esp, _id, _clase, _atleta, _datos, _at, y.id)
  on conflict (espacio, id) do update set datos = excluded.datos, borrado = false, at = greatest(excluded.at, public.registros.at), autor = excluded.autor, seq = nextval('privado.orden_cambios');
end $function$;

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

create or replace function privado.al_registrar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare prep uuid; n text; antes jsonb := case when tg_op = 'UPDATE' then old.datos end;
begin
  -- lo que llega tarde o de una copia restaurada no es novedad
  if new.borrado or new.at < (extract(epoch from now()) - 86400) * 1000 then return new; end if;
  select preparador_id into prep from public.perfiles where id = new.atleta_id;
  if new.clase = 'plan' and new.datos->>'estado' = 'activo' and antes->>'estado' is distinct from 'activo' then
    n := new.datos->>'tipo'; perform privado.avisa(new.atleta_id, n, case n when 'dieta' then 'Dieta nueva' else 'Rutina nueva' end, privado.nombre_corto(prep) || case n when 'dieta' then ' te ha preparado una dieta.' else ' te ha preparado una rutina.' end, case n when 'dieta' then '/dieta' else '/entreno' end);
  elsif new.clase = 'respuesta' and tg_op = 'INSERT' then perform privado.avisa(new.atleta_id, 'respuesta', 'Tu revisión', privado.nombre_corto(prep) || ' te ha contestado.', '/revision');
  elsif new.clase = 'revision' and tg_op = 'INSERT' then perform privado.avisa(prep, 'revision-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Ha enviado su revisión semanal.', '/equipo/' || new.atleta_id || '/revision');
  elsif new.clase = 'inicial' and new.datos ? 'enviada' and not coalesce(antes ? 'enviada', false) then perform privado.avisa(prep, 'inicial-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Ha rellenado el cuestionario inicial.', '/equipo/' || new.atleta_id);
  elsif new.clase = 'pausa' and tg_op = 'INSERT' and new.autor = new.atleta_id then perform privado.avisa(prep, 'pausa-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Te avisa de unos días sin entrenar.', '/equipo/' || new.atleta_id);
  elsif new.clase = 'reconocimiento' and tg_op = 'INSERT' then
    perform privado.avisa(new.atleta_id, 'reconocimiento', 'SAYAGO Arena', privado.nombre_corto(prep) || case new.datos ->> 'tipo' when 'medalla' then ' te ha dedicado una medalla.' else ' ha validado una de tus habilidades.' end, case new.datos ->> 'tipo' when 'medalla' then '/arena/signature' else '/arena/mastery' end);
  -- Coaching Studio: se avisa cuando el archivo ya ha llegado, no cuando se graba
  elsif new.clase = 'toma' and new.autor = new.atleta_id and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(prep, 'toma-' || new.atleta_id, privado.nombre_corto(new.atleta_id), case when new.datos ? 'de' then 'Ha vuelto a grabar lo que le corregiste.' else 'Te ha mandado una serie.' end, '/equipo/' || new.atleta_id || '/tecnica');
  elsif new.clase = 'correccion' and new.datos ? 'lista' and new.datos ->> 'estado' = 'enviada' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'correccion', 'Tienes una corrección', privado.nombre_corto(prep) || ' ha revisado tu serie.', '/correccion/' || new.id);
  elsif new.clase = 'evaluacion' and tg_op = 'INSERT' and new.datos ? 'correccionId' then perform privado.avisa(new.atleta_id, 'correccion', case new.datos ->> 'veredicto' when 'conseguida' then 'Corrección conseguida' else 'Tu nueva grabación' end, privado.nombre_corto(prep) || case new.datos ->> 'veredicto' when 'conseguida' then ' la da por buena.' else ' ya la ha visto.' end, '/tecnica/' || (new.datos ->> 'ejercicioId'));
  elsif new.clase = 'eco' and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'eco', 'Una indicación para ti', privado.nombre_corto(prep) || ' te la recordará en el ejercicio.', '/tecnica/' || (new.datos ->> 'ejercicioId'));
  elsif new.clase = 'cine' and new.datos ? 'lista' and not coalesce(antes ? 'lista', false) then perform privado.avisa(new.atleta_id, 'cine', 'Tu revisión en vídeo', privado.nombre_corto(prep) || ' te cuenta cómo vas.', '/cine/' || new.id);
  elsif new.clase = 'acuse' and new.datos ->> 'respuesta' = 'duda' and antes ->> 'respuesta' is distinct from 'duda' then perform privado.avisa(prep, 'duda-' || new.atleta_id, privado.nombre_corto(new.atleta_id), 'Tiene una duda con tu corrección.', '/equipo/' || new.atleta_id || '/tecnica');
  end if;
  return new;
exception when others then return new;
end $function$;

drop trigger aviso_registro on public.registros;
create trigger aviso_registro after insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('plan', 'respuesta', 'revision', 'inicial', 'pausa', 'reconocimiento', 'toma', 'correccion', 'evaluacion', 'eco', 'cine', 'acuse')) execute function privado.al_registrar();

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

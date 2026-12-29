-- SAYAGO Arena individual. Dos clases nuevas, privadas de cada atleta y su preparador:
--   reconocimiento: lo concede el preparador (medalla firmada o habilidad validada). El atleta solo lo lee.
--   vitrina: lo escribe el atleta (qué título, marco o decoración lleva y qué lecciones ha completado).
-- No borra ni cambia nada de lo que ya hay. Niveles, medallas, jefes y temporadas no se guardan: salen de los registros de siempre.
alter table public.registros drop constraint registros_clase_check;
alter table public.registros add constraint registros_clase_check check (clase in ('atleta','plan','sesion','dia','revision','respuesta','nota','aplazada','ejercicio','alimento','tarea','cumplida','objetivo','video','medida','inicial','plantilla','pausa','despensa','excepcion','reconocimiento','vitrina'));

create or replace function privado.aplicar(op jsonb, y public.perfiles) returns void language plpgsql security definer set search_path = '' as $$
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
    if (y.rol <> 'preparador' and p.clase not in ('medida', 'pausa', 'despensa')) or p.clase not in ('nota', 'aplazada', 'ejercicio', 'alimento', 'tarea', 'objetivo', 'video', 'medida', 'plantilla', 'pausa', 'despensa', 'excepcion', 'reconocimiento') then raise exception 'No se puede borrar este dato'; end if;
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
  elsif _clase in ('sesion', 'revision', 'cumplida', 'inicial', 'vitrina') then
    if y.rol <> 'atleta' or y.id <> _atleta then raise exception 'Solo el propio atleta puede registrar esto'; end if;
    if _clase = 'inicial' and privado.permiso(_atleta) < 5 then raise exception 'Falta aceptar el permiso ampliado para el cuestionario'; end if;
    if _clase = 'sesion' and p.id is null then _datos := _datos - 'traida'; end if;
  elsif _clase in ('dia', 'medida') then
    -- Ya se ha comprobado que es él mismo o su preparador. Lo que no estaba en el permiso anterior exige haber aceptado el nuevo.
    if (_clase = 'medida' or y.rol = 'preparador' or _datos ?| array['agua', 'sueno', 'cardio', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta', 'entreno', 'nota']) and privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para medidas y diario'; end if;
    if _clase = 'dia' and y.rol = 'preparador' then _datos := privado.traido(_datos); end if;
    if _clase = 'dia' and not privado.comido_valido(_datos) then raise exception 'Hay algo apuntado con valores imposibles'; end if;
  elsif _clase = 'despensa' then
    -- Alimentos, comidas, recetas y favoritos del atleta. Ya se ha comprobado que es él o su preparador.
    if coalesce(_datos ->> 'tipo', '') not in ('alimento', 'comida', 'receta', 'favorito') then raise exception 'Datos no válidos'; end if;
  elsif _clase = 'pausa' then
    -- La apunta cualquiera de los dos. El motivo puede ser una lesión o una enfermedad: exige el permiso que lo explica.
    if privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para avisar de una pausa'; end if;
    if coalesce(_datos ->> 'desde', '') !~ '^\d{4}-\d\d-\d\d$' or coalesce(_datos ->> 'hasta', '') !~ '^\d{4}-\d\d-\d\d$' or (_datos ->> 'hasta')::date - (_datos ->> 'desde')::date not between 0 and 89 then raise exception 'Fechas de la pausa no válidas'; end if;
  elsif y.rol <> 'preparador' then raise exception 'Solo el preparador puede cambiar esto'; end if;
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
end $$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;

/* Aviso al propio atleta cuando su preparador le reconoce algo. Nunca se avisa de lo que hace otra persona. */
create or replace function privado.al_registrar() returns trigger language plpgsql security definer set search_path = '' as $$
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
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger aviso_registro on public.registros;
create trigger aviso_registro after insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('plan', 'respuesta', 'revision', 'inicial', 'pausa', 'reconocimiento')) execute function privado.al_registrar();

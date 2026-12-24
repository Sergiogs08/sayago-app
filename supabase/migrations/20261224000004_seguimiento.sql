-- Seguimiento: diario completo (agua, sueño, cómo se siente), medidas cada pocas semanas y fotos de control.
alter table public.registros drop constraint registros_clase_check;
alter table public.registros add constraint registros_clase_check check (clase in ('atleta','plan','sesion','dia','revision','respuesta','nota','aplazada','ejercicio','alimento','tarea','cumplida','objetivo','video','medida'));

/* Versión del permiso vigente; 0 si no hay. La 4 añade medidas, pliegues, fotos de control y diario completo. */
create function privado.permiso(a uuid) returns int language sql stable security definer set search_path = '' as
$$ select coalesce((select case when c.version ~ '^[0-9]{1,4}$' then c.version::int else 0 end from public.consentimientos c where c.perfil_id = a and c.retirado is null), 0) $$;
grant execute on function privado.permiso(uuid) to authenticated;

create or replace function privado.unir_dia(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := privado.unir(a, b, '{peso,pasos,agua,sueno,cardio,calidad,energia,hambre,estres,digestion,molestia,dieta,entreno,nota}'); k text; v jsonb;
begin
  for k, v in select * from jsonb_each(b -> 'comidas') loop
    if coalesce((b #>> array['m', 'c:' || k])::numeric, 0) > coalesce((a #>> array['m', 'c:' || k])::numeric, 0) then
      r := jsonb_set(r, array['comidas'], coalesce(r -> 'comidas', '{}') || jsonb_build_object(k, v));
      r := jsonb_set(r, array['m'], coalesce(r -> 'm', '{}') || jsonb_build_object('c:' || k, b #> array['m', 'c:' || k]));
    end if;
  end loop;
  if jsonb_typeof(b -> 'extras') = 'object' then
    for k, v in select * from jsonb_each(b -> 'extras') loop
      if not coalesce(r -> 'extras', '{}') ? k or coalesce((v ->> 'at')::numeric, 0) > coalesce((r #>> array['extras', k, 'at'])::numeric, 0) then
        r := jsonb_set(r, array['extras'], coalesce(r -> 'extras', '{}') || jsonb_build_object(k, v));
      end if;
    end loop;
  end if;
  return r;
end $$;

/* Lo que trae el preparador rellena huecos y nunca pisa lo del atleta: marcas en segundos frente a milésimas. Igual que `traido` en operaciones.ts. */
create function privado.traido(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with c as (select k, floor((d #>> array['m', k])::numeric / 1000) t from unnest('{peso,pasos,agua,sueno,cardio,calidad,energia,hambre,estres,digestion,molestia,dieta,entreno,nota}'::text[]) k where d -> 'm' ? k)
  select jsonb_build_object('fecha', d -> 'fecha', 'comidas', '{}'::jsonb, 'm', coalesce((select jsonb_object_agg(k, t) from c), '{}')) || coalesce((select jsonb_object_agg(k, d -> k) from c where d ? k), '{}') $$;

/* Cada medida y cada foto llevan su marca: `v:cintura`, `fotos:perfil` */
create function privado.unir_medida(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := privado.unir(a, b, '{nota}'); c text; t jsonb; g text; k text;
begin
  for c, t in select * from jsonb_each(b -> 'm') loop
    g := split_part(c, ':', 1); k := substr(c, length(g) + 2);
    if g in ('v', 'fotos') and (t #>> '{}')::numeric > coalesce((a #>> array['m', c])::numeric, 0) then
      r := jsonb_set(r, array[g], case when b -> g ? k then coalesce(r -> g, '{}') || jsonb_build_object(k, b -> g -> k) else coalesce(r -> g, '{}') - k end);
      r := jsonb_set(r, '{m}', coalesce(r -> 'm', '{}') || jsonb_build_object(c, t));
    end if;
  end loop;
  return r;
end $$;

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
    if not jsonb_path_exists(p.datos, '$.contenido.dias[*].**.items[*]') then raise exception 'El plan está vacío: añade contenido antes de aprobarlo'; end if;
    select coalesce(max((datos ->> 'version')::int), 0) + 1 into v from public.registros where atleta_id = _atleta and clase = 'plan' and datos ->> 'tipo' = p.datos ->> 'tipo' and datos ->> 'estado' in ('activo', 'anterior');
    update public.registros set datos = datos || '{"estado":"anterior"}', at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where atleta_id = _atleta and clase = 'plan' and datos ->> 'tipo' = p.datos ->> 'tipo' and datos ->> 'estado' = 'activo';
    update public.registros set datos = datos || jsonb_build_object('estado', 'activo', 'version', v, 'aprobado', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id;
    return;
  end if;

  if _tipo = 'borrar' then
    if p.id is null then return; end if;
    if (y.rol <> 'preparador' and p.clase <> 'medida') or p.clase not in ('nota', 'aplazada', 'ejercicio', 'alimento', 'tarea', 'objetivo', 'video', 'medida') then raise exception 'No se puede borrar este dato'; end if;
    update public.registros set borrado = true, at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id; return;
  end if;
  if _tipo is distinct from 'guardar' then raise exception 'Operación desconocida'; end if;

  _clase := op ->> 'clase'; _datos := op -> 'datos';
  if jsonb_typeof(_datos) is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  if p.id is not null and p.clase <> _clase then raise exception 'El identificador pertenece a otro dato'; end if;
  if (_clase in ('ejercicio', 'alimento', 'video')) <> (_atleta is null) then raise exception 'Destino incorrecto'; end if;
  if _clase in ('sesion', 'revision', 'cumplida') then
    if y.rol <> 'atleta' or y.id <> _atleta then raise exception 'Solo el propio atleta puede registrar esto'; end if;
  elsif _clase in ('dia', 'medida') then
    -- Ya se ha comprobado que es él mismo o su preparador. Lo que no estaba en el permiso anterior exige haber aceptado el nuevo.
    if (_clase = 'medida' or y.rol = 'preparador' or _datos ?| array['agua', 'sueno', 'cardio', 'calidad', 'energia', 'hambre', 'estres', 'digestion', 'molestia', 'dieta', 'entreno', 'nota']) and privado.permiso(_atleta) < 4 then raise exception 'Falta aceptar el permiso ampliado para medidas y diario'; end if;
    if _clase = 'dia' and y.rol = 'preparador' then _datos := privado.traido(_datos); end if;
  elsif y.rol <> 'preparador' then raise exception 'Solo el preparador puede cambiar esto'; end if;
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

create or replace function public.sincronizar(desde bigint, operaciones jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); org uuid; op jsonb; mal jsonb := '[]'; res jsonb; fin bigint; n int; tope constant int := 400; tocados uuid[] := '{}';
begin
  if y.id is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if jsonb_typeof(operaciones) <> 'array' or jsonb_array_length(operaciones) > 200 then raise exception 'Envío no válido'; end if;
  org := coalesce(y.preparador_id, y.id);
  perform pg_advisory_xact_lock(hashtextextended(org::text, 7)); -- ordena los cambios de un mismo equipo
  for op in select * from jsonb_array_elements(operaciones) loop
    begin
      perform privado.aplicar(op, y);
      tocados := tocados || coalesce(nullif(op ->> 'atletaId', '')::uuid, org);
    exception when others then
      mal := mal || jsonb_build_object('opId', op ->> 'opId', 'id', op ->> 'id', 'motivo', case when sqlstate = 'P0001' then sqlerrm else 'El dato no es válido' end);
    end;
  end loop;
  if cardinality(tocados) > 0 then
    if y.rol = 'atleta' then update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = org;
    else update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = any (tocados) or (org = any (tocados) and perfil_id in (select id from public.perfiles where preparador_id = org)); end if;
  end if;
  with esp as (select org e union select id from public.perfiles where (preparador_id = y.id or id = y.id) and privado.consiente(id)),
  c as (select r.* from esp join public.registros r on r.espacio = esp.e where r.seq > desde
        and privado.visible(r.espacio, r.atleta_id, r.clase, r.datos) order by r.seq limit tope)
  select coalesce(jsonb_agg(jsonb_build_object('clase', clase, 'id', id, 'atletaId', atleta_id, 'datos', datos, 'borrado', borrado, 'at', at, 'autor', autor, 'seq', seq) order by seq), '[]'), max(seq), count(*) into res, fin, n from c;
  return jsonb_build_object('cambios', res, 'seq', coalesce(fin, desde), 'mas', n = tope, 'rechazadas', mal,
    'atletas', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nombre', f.nombre, 'consiente', privado.consiente(f.id), 'permiso', privado.permiso(f.id))), '[]') from public.perfiles f where f.preparador_id = y.id or (f.id = y.id and f.rol = 'atleta')));
end $$;

revoke execute on function privado.traido(jsonb), privado.unir_medida(jsonb, jsonb), privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;

-- ——— Fotos de control: almacén privado, una carpeta por atleta. Se conservan mientras dure la asesoría. ———
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg']) on conflict (id) do nothing;
create policy "fotos de control mías o de mi cliente" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (privado.carpeta(name) = (select auth.uid()) or privado.accede(privado.carpeta(name))));
create policy "subo fotos de control" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and privado.accede(privado.carpeta(name)) and privado.permiso(privado.carpeta(name)) >= 4);
create policy "borro fotos de control" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (privado.carpeta(name) = (select auth.uid()) or privado.es_mi_cliente(privado.carpeta(name))));

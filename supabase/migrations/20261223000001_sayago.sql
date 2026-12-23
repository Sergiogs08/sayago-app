-- SAYAGO: esquema completo. Se puede pegar entero en el editor SQL de un proyecto nuevo de Supabase.
-- Regla general: nadie escribe directamente en las tablas. Todo pasa por funciones que comprueban quién eres.

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
grant usage on schema privado to authenticated;
create extension if not exists pgcrypto with schema extensions;

-- ——— Personas ———
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol text not null check (rol in ('preparador', 'atleta')),
  nombre text not null check (char_length(nombre) between 1 and 80),
  preparador_id uuid references public.perfiles (id) on delete restrict,
  creado timestamptz not null default now(),
  check ((rol = 'atleta') = (preparador_id is not null))
);
create index on public.perfiles (preparador_id);

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  preparador_id uuid references public.perfiles (id) on delete cascade, -- null: invitación del propio preparador
  nombre text not null check (char_length(nombre) between 1 and 80),
  ficha jsonb not null default '{}',
  codigo_hash bytea not null unique,
  creada timestamptz not null default now(),
  caduca timestamptz not null,
  usada timestamptz,
  usada_por uuid references public.perfiles (id) on delete set null
);
create index on public.invitaciones (preparador_id);
create index on public.invitaciones (usada_por);

-- Un código de un solo uso para poner contraseña nueva, sin depender del correo
create table privado.recuperaciones (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  codigo_hash bytea not null unique, caduca timestamptz not null
);

create table public.consentimientos (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  version text not null check (char_length(version) <= 20),
  texto_sha256 text not null check (texto_sha256 ~ '^[0-9a-f]{64}$'),
  aceptado timestamptz not null default now(),
  retirado timestamptz,
  responsable jsonb not null -- quién respondía de los datos cuando lo aceptó
);
create unique index un_consentimiento_vigente on public.consentimientos (perfil_id) where retirado is null;

-- Responsable del tratamiento. Lo rellena el preparador en Ajustes y sin él no se puede invitar.
create table public.responsables (
  preparador_id uuid primary key references public.perfiles (id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 3 and 120),
  correo text not null check (char_length(correo) <= 200 and correo ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  domicilio text check (char_length(domicilio) <= 200),
  actualizado timestamptz not null default now()
);

-- ——— Datos de entrenamiento y nutrición ———
create sequence privado.orden_cambios;
create table public.registros (
  espacio uuid not null references public.perfiles (id) on delete cascade, -- atleta dueño, o preparador si es biblioteca común
  id text not null check (char_length(id) between 1 and 120),
  clase text not null check (clase in ('atleta','plan','sesion','dia','revision','respuesta','nota','aplazada','ejercicio','alimento','tarea','cumplida','objetivo','video')),
  atleta_id uuid references public.perfiles (id) on delete cascade,
  datos jsonb not null check (pg_column_size(datos) < 200000),
  borrado boolean not null default false,
  at bigint not null, autor uuid not null,
  seq bigint not null default nextval('privado.orden_cambios'),
  primary key (espacio, id),
  check (atleta_id is null or atleta_id = espacio),
  check ((clase in ('ejercicio','alimento','video')) = (atleta_id is null))
);
create index on public.registros (espacio, seq);
create index on public.registros (atleta_id);
create unique index un_plan_activo on public.registros (atleta_id, (datos ->> 'tipo')) where clase = 'plan' and datos ->> 'estado' = 'activo' and not borrado;

-- Avisa por tiempo real de que hay algo nuevo, sin enviar datos
create table public.pulsos (perfil_id uuid primary key references public.perfiles (id) on delete cascade, seq bigint not null default 0);

create table public.mensajes (
  id uuid primary key,
  atleta_id uuid not null references public.perfiles (id) on delete cascade, -- la conversación es la del atleta con su preparador
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 4000),
  creado timestamptz not null default now(),
  leido timestamptz
);
create index on public.mensajes (atleta_id, creado);
create index on public.mensajes (autor_id);

-- Quién hizo qué con los datos de un cliente. Sin datos de salud.
create table public.auditoria (
  id bigint generated always as identity primary key,
  preparador_id uuid references public.perfiles (id) on delete cascade,
  quien uuid, accion text not null, detalle text, cuando timestamptz not null default now()
);
create index on public.auditoria (preparador_id);

-- ——— Vídeos propios del preparador: almacén privado, una carpeta por preparador ———
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm']) on conflict (id) do nothing;

-- ——— Quién puede ver qué ———
create function privado.yo() returns public.perfiles language sql stable security definer set search_path = '' as
$$ select p from public.perfiles p where p.id = (select auth.uid()) $$;

create function privado.consiente(a uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.consentimientos c where c.perfil_id = a and c.retirado is null) $$;

create function privado.es_mi_cliente(a uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.perfiles p where p.id = a and p.preparador_id = (select auth.uid())) $$;

/* Acceso a los datos de un atleta: él mismo o su preparador, y solo mientras exista consentimiento */
create function privado.accede(a uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select a is not null and (a = (select auth.uid()) or privado.es_mi_cliente(a)) and privado.consiente(a) $$;

create function privado.mi_preparador() returns uuid language sql stable security definer set search_path = '' as
$$ select coalesce(p.preparador_id, p.id) from public.perfiles p where p.id = (select auth.uid()) $$;

create function privado.visible(espacio uuid, atleta uuid, clase text, datos jsonb) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when atleta is null then espacio = privado.mi_preparador()
    when not privado.accede(atleta) then false
    when atleta <> (select auth.uid()) then true -- su preparador
    when clase in ('nota', 'aplazada') then false
    when clase = 'plan' then datos ->> 'estado' in ('activo', 'anterior')
    else true end $$;

alter table public.perfiles enable row level security;
alter table public.invitaciones enable row level security;
alter table public.consentimientos enable row level security;
alter table public.responsables enable row level security; -- sin permisos directos: solo por sus funciones
alter table public.registros enable row level security;
alter table public.pulsos enable row level security;
alter table public.mensajes enable row level security;
alter table public.auditoria enable row level security;
alter table privado.recuperaciones enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.perfiles, public.consentimientos, public.registros, public.pulsos, public.mensajes, public.auditoria to authenticated;
grant select (id, preparador_id, nombre, creada, caduca, usada, usada_por) on public.invitaciones to authenticated;

create policy "yo, mis clientes y mi preparador" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or preparador_id = (select auth.uid()) or id = (select privado.mi_preparador()));
create policy "mis invitaciones" on public.invitaciones for select to authenticated using (preparador_id = (select auth.uid()));
create policy "mi consentimiento y el de mis clientes" on public.consentimientos for select to authenticated
  using (perfil_id = (select auth.uid()) or privado.es_mi_cliente(perfil_id));
create policy "datos propios o de mis clientes" on public.registros for select to authenticated using (privado.visible(espacio, atleta_id, clase, datos));
create policy "mi pulso" on public.pulsos for select to authenticated using (perfil_id = (select auth.uid()));
create policy "mi conversación" on public.mensajes for select to authenticated using (privado.accede(atleta_id));
create policy "mi registro de actividad" on public.auditoria for select to authenticated using (preparador_id = (select auth.uid()));

create policy "vídeos de mi equipo" on storage.objects for select to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select privado.mi_preparador())::text);
create policy "subo mis vídeos" on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.rol = 'preparador'));
create policy "borro mis vídeos" on storage.objects for delete to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.rol = 'preparador'));

-- ——— Invitaciones y alta ———
create function privado.huella(codigo text) returns bytea language sql immutable set search_path = '' as
$$ select extensions.digest(upper(regexp_replace(codigo, '[^A-Za-z0-9]', '', 'g')), 'sha256') $$;

create function privado.codigo_nuevo() returns text language sql volatile set search_path = '' as
$$ select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 31), 1) || case when i in (4, 8, 12, 16) then '-' else '' end, '' order by i) from generate_series(1, 20) i $$;

create function privado.responsable_de(preparador uuid) returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('nombre', r.nombre, 'correo', r.correo, 'domicilio', r.domicilio) from public.responsables r where r.preparador_id = preparador $$;
/* El de mi preparador, o el mío si lo soy */
create function public.ver_responsable() returns jsonb language sql stable security definer set search_path = '' as $$ select privado.responsable_de(privado.mi_preparador()) $$;
create function public.fijar_responsable(nombre text, correo text, domicilio text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Solo el preparador puede cambiar esto' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(nombre, ''))) not between 3 and 120 then raise exception 'Escribe tu nombre completo o tu razón social'; end if;
  if btrim(coalesce(correo, '')) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Ese correo no parece válido'; end if;
  insert into public.responsables as r (preparador_id, nombre, correo, domicilio) values (y.id, btrim(fijar_responsable.nombre), btrim(fijar_responsable.correo), nullif(btrim(coalesce(fijar_responsable.domicilio, '')), ''))
    on conflict (preparador_id) do update set nombre = excluded.nombre, correo = excluded.correo, domicilio = excluded.domicilio, actualizado = now();
  insert into public.auditoria (preparador_id, quien, accion) values (y.id, y.id, 'Responsable de datos actualizado');
  return privado.responsable_de(y.id);
end $$;

create function public.crear_invitacion(nombre text, ficha jsonb default '{}') returns text language plpgsql security definer set search_path = '' as $$
declare c text := privado.codigo_nuevo(); y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Solo el preparador puede invitar' using errcode = '42501'; end if;
  if privado.responsable_de(y.id) is null then raise exception 'Antes de invitar, rellena en Ajustes quién es el responsable de los datos'; end if;
  if pg_column_size(ficha) > 4000 then raise exception 'La ficha es demasiado grande'; end if;
  insert into public.invitaciones (preparador_id, nombre, ficha, codigo_hash, caduca) values (y.id, btrim(crear_invitacion.nombre), ficha, privado.huella(c), now() + interval '7 days');
  return c;
end $$;

create function public.anular_invitacion(invitacion uuid) returns void language sql security definer set search_path = '' as
$$ delete from public.invitaciones where id = invitacion and preparador_id = (select auth.uid()) and usada is null $$;

/* Lo que ve quien abre el enlace antes de registrarse */
create function public.ver_invitacion(codigo text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', i.nombre, 'preparador', p.nombre, 'responsable', privado.responsable_de(i.preparador_id)) from public.invitaciones i left join public.perfiles p on p.id = i.preparador_id
  where i.codigo_hash = privado.huella(codigo) and i.usada is null and i.caduca > now() $$;

/* Sin invitación válida no se crea ninguna cuenta */
create function privado.al_registrarse() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.invitaciones;
begin
  update public.invitaciones set usada = now() where codigo_hash = privado.huella(coalesce(new.raw_user_meta_data ->> 'codigo', '')) and usada is null and caduca > now() returning * into i;
  if i.id is null then raise exception 'INVITACION_NO_VALIDA'; end if;
  insert into public.perfiles (id, rol, nombre, preparador_id) values (new.id, case when i.preparador_id is null then 'preparador' else 'atleta' end, i.nombre, i.preparador_id);
  update public.invitaciones set usada_por = new.id where id = i.id;
  insert into public.pulsos (perfil_id) values (new.id);
  if i.preparador_id is not null then
    perform pg_advisory_xact_lock(hashtextextended(i.preparador_id::text, 7));
    insert into public.registros (espacio, id, clase, atleta_id, datos, at, autor)
    values (new.id, new.id::text, 'atleta', new.id, jsonb_build_object('nombre', i.nombre, 'nivel', 'principiante', 'fase', 'mantenimiento', 'objetivo', '', 'alta', to_char(now(), 'YYYY-MM-DD'), 'ritmo', '[-0.5, 0.5]'::jsonb, 'volumen', '{}'::jsonb, 'activo', true) || i.ficha || jsonb_build_object('nombre', i.nombre), (extract(epoch from now()) * 1000)::bigint, i.preparador_id);
    update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = i.preparador_id;
  end if;
  return new;
end $$;
create trigger alta_con_invitacion after insert on auth.users for each row execute function privado.al_registrarse();

-- ——— Recuperar el acceso (sin correo) ———
create function public.crear_recuperacion(atleta uuid) returns text language plpgsql security definer set search_path = '' as $$
declare c text := privado.codigo_nuevo();
begin
  if not privado.es_mi_cliente(atleta) then raise exception 'No es tu cliente' using errcode = '42501'; end if;
  insert into privado.recuperaciones values (atleta, privado.huella(c), now() + interval '24 hours') on conflict (perfil_id) do update set codigo_hash = excluded.codigo_hash, caduca = excluded.caduca;
  insert into public.auditoria (preparador_id, quien, accion, detalle) values (auth.uid(), auth.uid(), 'Código de acceso nuevo', (select nombre from public.perfiles where id = atleta));
  return c;
end $$;
create function public.usar_recuperacion(codigo text, clave text) returns text language plpgsql security definer set search_path = '' as $$
declare a uuid; correo text;
begin
  if char_length(clave) < 10 then raise exception 'La contraseña necesita al menos 10 caracteres'; end if;
  delete from privado.recuperaciones where codigo_hash = privado.huella(codigo) and caduca > now() returning perfil_id into a;
  if a is null then raise exception 'El código no es válido o ha caducado'; end if;
  update auth.users set encrypted_password = extensions.crypt(clave, extensions.gen_salt('bf', 10)), updated_at = now() where id = a returning email into correo;
  delete from auth.sessions where user_id = a;
  return correo;
end $$;

-- ——— Consentimiento ———
create function public.aceptar_consentimiento(version text, texto_sha256 text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if privado.yo() is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if public.ver_responsable() is null then raise exception 'Tu preparador aún no ha indicado quién es el responsable de los datos'; end if;
  update public.consentimientos set retirado = now() where perfil_id = auth.uid() and retirado is null;
  insert into public.consentimientos (perfil_id, version, texto_sha256, responsable) values (auth.uid(), version, texto_sha256, public.ver_responsable());
  perform pg_advisory_xact_lock(hashtextextended(privado.mi_preparador()::text, 7));
  update public.registros set seq = nextval('privado.orden_cambios') where atleta_id = auth.uid(); -- vuelven a enviarse a quien los había perdido
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (auth.uid(), privado.mi_preparador());
end $$;
create function public.retirar_consentimiento() returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.consentimientos set retirado = now() where perfil_id = auth.uid() and retirado is null;
  insert into public.auditoria (preparador_id, quien, accion, detalle) select preparador_id, id, 'Consentimiento retirado', nombre from public.perfiles where id = auth.uid() and preparador_id is not null;
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (auth.uid(), privado.mi_preparador());
end $$;

-- ——— Escritura: una sola puerta, mismas reglas que src/dominio/operaciones.ts ———
create function privado.unir(a jsonb, b jsonb, campos text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare c text; r jsonb := a;
begin
  foreach c in array campos loop
    if coalesce((b #>> array['m', c])::numeric, 0) > coalesce((a #>> array['m', c])::numeric, 0) then
      r := case when b ? c then jsonb_set(r, array[c], b -> c) else r - c end;
      r := jsonb_set(r, array['m'], coalesce(r -> 'm', '{}') || jsonb_build_object(c, b #> array['m', c]));
    end if;
  end loop;
  return r;
end $$;
create function privado.unir_sesion(a jsonb, b jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select privado.unir(a, b, '{fin,esfuerzo,nota}') || jsonb_build_object(
    'inicio', least((a ->> 'inicio')::numeric, (b ->> 'inicio')::numeric),
    'series', coalesce((select jsonb_object_agg(k, case when x.value is null or (y.value ->> 'at')::numeric > (x.value ->> 'at')::numeric then y.value else x.value end)
      from jsonb_each(a -> 'series') x full join jsonb_each(b -> 'series') y using (key), lateral (select coalesce(x.key, y.key) k) q), '{}')) $$;
create function privado.unir_dia(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := privado.unir(a, b, '{peso,pasos}'); k text; v jsonb;
begin
  for k, v in select * from jsonb_each(b -> 'comidas') loop
    if coalesce((b #>> array['m', 'c:' || k])::numeric, 0) > coalesce((a #>> array['m', 'c:' || k])::numeric, 0) then
      r := jsonb_set(r, array['comidas'], coalesce(r -> 'comidas', '{}') || jsonb_build_object(k, v));
      r := jsonb_set(r, array['m'], coalesce(r -> 'm', '{}') || jsonb_build_object('c:' || k, b #> array['m', 'c:' || k]));
    end if;
  end loop;
  return r;
end $$;

create function privado.aplicar(op jsonb, y public.perfiles) returns void language plpgsql security definer set search_path = '' as $$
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
    if y.rol <> 'preparador' or p.clase not in ('nota', 'aplazada', 'ejercicio', 'alimento', 'tarea', 'objetivo', 'video') then raise exception 'No se puede borrar este dato'; end if;
    update public.registros set borrado = true, at = _at, autor = y.id, seq = nextval('privado.orden_cambios') where espacio = _esp and id = _id; return;
  end if;
  if _tipo is distinct from 'guardar' then raise exception 'Operación desconocida'; end if;

  _clase := op ->> 'clase'; _datos := op -> 'datos';
  if jsonb_typeof(_datos) is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  if p.id is not null and p.clase <> _clase then raise exception 'El identificador pertenece a otro dato'; end if;
  if (_clase in ('ejercicio', 'alimento', 'video')) <> (_atleta is null) then raise exception 'Destino incorrecto'; end if;
  if _clase in ('sesion', 'dia', 'revision', 'cumplida') then
    if y.rol <> 'atleta' or y.id <> _atleta then raise exception 'Solo el propio atleta puede registrar esto'; end if;
  elsif y.rol <> 'preparador' then raise exception 'Solo el preparador puede cambiar esto'; end if;
  if _clase = 'atleta' and _id <> _atleta::text then raise exception 'Identificador de atleta incorrecto'; end if;
  if _clase = 'plan' then
    if _datos ->> 'estado' is distinct from 'borrador' then raise exception 'Los planes se guardan como borrador y se aprueban aparte'; end if;
    if p.id is not null and p.datos ->> 'estado' <> 'borrador' then raise exception 'Un plan aprobado no se modifica: crea un borrador nuevo'; end if;
  end if;
  if p.id is not null then
    if _clase = 'sesion' then _datos := privado.unir_sesion(p.datos, _datos);
    elsif _clase = 'dia' then _datos := privado.unir_dia(p.datos, _datos);
    elsif p.at > _at then return; end if;
  end if;
  insert into public.registros (espacio, id, clase, atleta_id, datos, at, autor) values (_esp, _id, _clase, _atleta, _datos, _at, y.id)
  on conflict (espacio, id) do update set datos = excluded.datos, borrado = false, at = greatest(excluded.at, public.registros.at), autor = excluded.autor, seq = nextval('privado.orden_cambios');
end $$;

/* Recibe lo pendiente del dispositivo y devuelve lo que ha cambiado. Repetir un envío no duplica nada. */
create function public.sincronizar(desde bigint, operaciones jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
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
    'atletas', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nombre', f.nombre, 'consiente', privado.consiente(f.id))), '[]') from public.perfiles f where f.preparador_id = y.id or (f.id = y.id and f.rol = 'atleta')));
end $$;

-- ——— Chat ———
create function public.enviar_mensaje(id uuid, atleta uuid, texto text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not privado.accede(atleta) then raise exception 'Sin permiso en esta conversación' using errcode = '42501'; end if;
  insert into public.mensajes (id, atleta_id, autor_id, texto) values (enviar_mensaje.id, atleta, auth.uid(), btrim(enviar_mensaje.texto)) on conflict do nothing;
end $$;
create function public.marcar_leidos(atleta uuid) returns void language sql security definer set search_path = '' as
$$ update public.mensajes set leido = now() where atleta_id = atleta and autor_id <> (select auth.uid()) and leido is null and privado.accede(atleta) $$;

-- ——— Derechos del cliente: exportar, borrar; y copia del preparador ———
create function public.exportar_cliente(atleta uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare soy boolean := atleta = auth.uid();
begin
  if not (soy or privado.es_mi_cliente(atleta)) then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if not soy and not privado.consiente(atleta) then raise exception 'El cliente ha retirado su consentimiento'; end if;
  insert into public.auditoria (preparador_id, quien, accion, detalle) select preparador_id, auth.uid(), 'Exportación de datos', nombre from public.perfiles where id = atleta;
  return jsonb_build_object('formato', 'sayago-1', 'exportado', now(), 'perfil', (select to_jsonb(p) from public.perfiles p where p.id = atleta),
    'consentimientos', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.consentimientos c where c.perfil_id = atleta),
    -- El cliente recibe todo lo suyo, también las notas sobre él; los borradores no aprobados no
    'registros', (select coalesce(jsonb_agg(to_jsonb(r) order by r.seq), '[]') from public.registros r where r.atleta_id = atleta and not (soy and r.clase = 'plan' and r.datos ->> 'estado' in ('borrador', 'descartado'))),
    'mensajes', (select coalesce(jsonb_agg(to_jsonb(m) order by m.creado), '[]') from public.mensajes m where m.atleta_id = atleta));
end $$;
create function public.copia_completa() returns jsonb language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  insert into public.auditoria (preparador_id, quien, accion) values (y.id, y.id, 'Copia de seguridad');
  return jsonb_build_object('formato', 'sayago-1', 'exportado', now(), 'preparador', y.id,
    'perfiles', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.perfiles p where p.preparador_id = y.id),
    'registros', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.registros r where r.espacio = y.id or r.atleta_id in (select id from public.perfiles where preparador_id = y.id and privado.consiente(id))),
    'mensajes', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.mensajes m where m.atleta_id in (select id from public.perfiles where preparador_id = y.id and privado.consiente(id))));
end $$;
/* Repone lo que falte o esté más atrasado que la copia. No toca cuentas ni pisa datos más recientes. */
create function public.restaurar_copia(copia jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); n int; q int;
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if copia ->> 'formato' is distinct from 'sayago-1' then raise exception 'El archivo no es una copia de SAYAGO'; end if;
  perform pg_advisory_xact_lock(hashtextextended(y.id::text, 7));
  with x as (select * from jsonb_populate_recordset(null::public.registros, copia -> 'registros')),
  ok as (select x.* from x where (x.espacio = y.id and x.atleta_id is null) or (x.atleta_id = x.espacio and exists (select 1 from public.perfiles p where p.id = x.atleta_id and p.preparador_id = y.id) and privado.consiente(x.atleta_id)))
  insert into public.registros as r (espacio, id, clase, atleta_id, datos, borrado, at, autor)
    select espacio, id, clase, atleta_id, datos, borrado, at, autor from ok order by (datos ->> 'estado' = 'activo') nulls first
    on conflict (espacio, id) do update set datos = excluded.datos, borrado = excluded.borrado, at = excluded.at, autor = excluded.autor, seq = nextval('privado.orden_cambios') where r.at < excluded.at;
  get diagnostics n = row_count;
  insert into public.mensajes select m.* from jsonb_populate_recordset(null::public.mensajes, copia -> 'mensajes') m
    where exists (select 1 from public.perfiles p where p.id = m.atleta_id and p.preparador_id = y.id) and m.autor_id in (y.id, m.atleta_id) and privado.consiente(m.atleta_id) on conflict do nothing;
  get diagnostics q = row_count;
  insert into public.auditoria (preparador_id, quien, accion, detalle) values (y.id, y.id, 'Copia restaurada', n + q || ' elementos');
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = y.id or perfil_id in (select id from public.perfiles where preparador_id = y.id);
  return n + q;
end $$;
/* Borra la cuenta y todo lo suyo, en cascada y sin vuelta atrás */
create function public.eliminar_cliente(atleta uuid) returns void language plpgsql security definer set search_path = '' as $$
declare p public.perfiles;
begin
  select * into p from public.perfiles where id = atleta and rol = 'atleta' and (id = auth.uid() or preparador_id = auth.uid());
  if p.id is null then raise exception 'Sin permiso' using errcode = '42501'; end if;
  update public.auditoria set detalle = 'Cliente eliminado' where preparador_id = p.preparador_id and (quien = p.id or detalle = p.nombre);
  delete from public.invitaciones where usada_por = p.id;
  delete from auth.users where id = p.id;
  insert into public.auditoria (preparador_id, quien, accion) values (p.preparador_id, auth.uid(), 'Cliente eliminado');
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = p.preparador_id;
end $$;

-- ——— Qué funciones se pueden llamar desde la app ———
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant execute on function public.ver_invitacion(text), public.usar_recuperacion(text, text) to anon, authenticated;
grant execute on function public.crear_invitacion(text, jsonb), public.anular_invitacion(uuid), public.crear_recuperacion(uuid), public.ver_responsable(), public.fijar_responsable(text, text, text), public.aceptar_consentimiento(text, text), public.retirar_consentimiento(),
  public.sincronizar(bigint, jsonb), public.enviar_mensaje(uuid, uuid, text), public.marcar_leidos(uuid), public.exportar_cliente(uuid), public.copia_completa(), public.restaurar_copia(jsonb), public.eliminar_cliente(uuid) to authenticated;
grant execute on function privado.es_mi_cliente(uuid), privado.accede(uuid), privado.mi_preparador(), privado.visible(uuid, uuid, text, jsonb), privado.consiente(uuid) to authenticated;

-- ——— Tiempo real ———
alter publication supabase_realtime add table public.mensajes, public.pulsos;

/* Solo desde el editor SQL: crea la invitación del preparador */
create function privado.invitar_preparador(nombre text) returns text language plpgsql set search_path = '' as $$
declare c text := privado.codigo_nuevo();
begin
  if exists (select 1 from public.perfiles where rol = 'preparador') then raise exception 'Ya existe un preparador'; end if;
  delete from public.invitaciones where preparador_id is null;
  insert into public.invitaciones (nombre, codigo_hash, caduca) values (nombre, privado.huella(c), now() + interval '2 days');
  return c;
end $$;
revoke execute on function privado.invitar_preparador(text) from public, anon, authenticated;

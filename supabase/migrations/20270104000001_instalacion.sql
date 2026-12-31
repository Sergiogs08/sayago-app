-- App privada por enlace: invitaciones que se renuevan, código corto para pasar del navegador a la app instalada, y saber cómo va cada alta.
-- Solo añade. La web publicada antes que esta sigue funcionando igual con ella puesta. Vuelta atrás: supabase/reversion/20270104_instalacion.sql

-- ——— Invitaciones ———
alter table public.invitaciones add column if not exists abierta timestamptz, add column if not exists enviada timestamptz, add column if not exists renovada timestamptz;
comment on column public.invitaciones.abierta is 'Primera vez que alguien abrió el enlace: lo confirma el servidor';
comment on column public.invitaciones.enviada is 'Lo dice el preparador: WhatsApp no confirma nada a la app';
grant select (abierta, enviada, renovada) on public.invitaciones to authenticated;

-- El iPhone no pasa nada de Safari a la app instalada. El enlace se cambia allí por un código corto que se escribe o se pega una vez dentro de la app.
create table if not exists privado.activaciones (
  invitacion_id uuid primary key references public.invitaciones (id) on delete cascade,
  codigo_hash bytea not null unique, caduca timestamptz not null
);
alter table privado.activaciones enable row level security;

-- Intentos fallidos por conexión. De la dirección solo se guarda una huella que cambia cada día.
create table if not exists privado.intentos (quien bytea primary key, n int not null default 0, desde timestamptz not null default now());
alter table privado.intentos enable row level security;
create or replace function privado.quien_llama() returns bytea language plpgsql stable set search_path = '' as $$
declare h jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
begin return extensions.digest(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '-') || current_date::text, 'sha256'); end $$;

create or replace function privado.corto_nuevo() returns text language sql volatile set search_path = '' as
$$ select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 31), 1) || case when i = 4 then '-' else '' end, '' order by i) from generate_series(1, 8) i $$;
/* La invitación a la que lleva un código, largo o corto, valga ya o no */
create or replace function privado.invitacion_de(codigo text) returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.invitaciones where codigo_hash = privado.huella(codigo)
  union all select invitacion_id from privado.activaciones where codigo_hash = privado.huella(codigo) and caduca > now() limit 1 $$;

create or replace function public.mirar_invitacion(codigo text, con_corto boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.invitaciones; q bytea := privado.quien_llama(); c text; fin timestamptz;
begin
  delete from privado.intentos where desde < now() - interval '15 minutes';
  if coalesce((select n from privado.intentos where quien = q), 0) >= 30 then return jsonb_build_object('estado', 'espera'); end if;
  select * into i from public.invitaciones where id = privado.invitacion_de(codigo);
  if i.id is null then
    insert into privado.intentos (quien, n) values (q, 1) on conflict (quien) do update set n = privado.intentos.n + 1;
    return jsonb_build_object('estado', 'no');
  end if;
  if i.usada is not null then return jsonb_build_object('estado', 'usada'); end if;
  if i.caduca <= now() then return jsonb_build_object('estado', 'caducada'); end if;
  update public.invitaciones set abierta = coalesce(abierta, now()) where id = i.id;
  if con_corto then
    c := privado.corto_nuevo(); fin := least(now() + interval '24 hours', i.caduca);
    delete from privado.activaciones where caduca <= now();
    insert into privado.activaciones values (i.id, privado.huella(c), fin) on conflict (invitacion_id) do update set codigo_hash = excluded.codigo_hash, caduca = excluded.caduca;
  end if;
  return jsonb_build_object('estado', 'vale', 'nombre', i.nombre, 'preparador', (select p.nombre from public.perfiles p where p.id = i.preparador_id), 'responsable', privado.responsable_de(i.preparador_id), 'caduca', i.caduca, 'corto', c, 'corto_caduca', fin);
end $$;

create or replace function public.nueva_invitacion(nombre text, ficha jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare c text := public.crear_invitacion(nombre, ficha);
begin return (select jsonb_build_object('id', i.id, 'codigo', c, 'caduca', i.caduca) from public.invitaciones i where i.codigo_hash = privado.huella(c)); end $$;
/* El enlace de antes deja de valer en ese momento */
create or replace function public.renovar_invitacion(invitacion uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c text := privado.codigo_nuevo(); y public.perfiles := privado.yo(); fin timestamptz := now() + interval '7 days';
begin
  update public.invitaciones set codigo_hash = privado.huella(c), caduca = fin, renovada = now(), abierta = null, enviada = null where id = invitacion and preparador_id = y.id and usada is null;
  if not found then raise exception 'Esa invitación ya no se puede renovar' using errcode = '42501'; end if;
  delete from privado.activaciones where invitacion_id = invitacion;
  return jsonb_build_object('id', invitacion, 'codigo', c, 'caduca', fin);
end $$;
create or replace function public.marcar_invitacion(invitacion uuid, si boolean) returns void language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin update public.invitaciones set enviada = case when si then now() end where id = invitacion and preparador_id = y.id and usada is null; end $$;

/* El alta acepta el código largo del enlace o el corto de la app. Sigue valiendo una sola vez: quien llega segundo se queda fuera. */
create or replace function privado.al_registrarse() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.invitaciones;
begin
  update public.invitaciones set usada = now() where id = privado.invitacion_de(coalesce(new.raw_user_meta_data ->> 'codigo', '')) and usada is null and caduca > now() returning * into i;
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
create or replace function public.crear_cuenta(codigo text, correo text, clave text) returns text language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(correo, ''))); u uuid := gen_random_uuid();
begin
  if not exists (select 1 from public.invitaciones i where i.id = privado.invitacion_de(crear_cuenta.codigo) and i.usada is null and i.caduca > now()) then raise exception 'INVITACION_NO_VALIDA'; end if;
  if char_length(coalesce(clave, '')) < 10 then raise exception 'La contraseña necesita al menos 10 caracteres'; end if;
  if octet_length(clave) > 72 then raise exception 'La contraseña es demasiado larga'; end if;
  if lower(clave) in (e, split_part(e, '@', 1)) then raise exception 'La contraseña no puede ser tu usuario ni tu correo'; end if;
  if e !~ '@' then
    if e !~ '^[a-z0-9._-]{3,30}$' then raise exception 'El usuario lleva entre 3 y 30 letras o números, sin espacios ni acentos'; end if;
    e := e || '@sayago.invalid';
  elsif char_length(e) > 200 or e !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Ese correo no parece válido'; end if;
  if exists (select 1 from auth.users where email = e) then raise exception 'Ese usuario o correo ya tiene una cuenta. Elige otro o entra con ella'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', u, 'authenticated', 'authenticated', e, extensions.crypt(clave, extensions.gen_salt('bf', 10)), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('codigo', codigo), now(), now(), '', '', '', '');
  update auth.users set raw_user_meta_data = '{}' where id = u; -- el código ya ha hecho su trabajo: no se queda guardado
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
  values (gen_random_uuid(), u, u::text, 'email', jsonb_build_object('sub', u::text, 'email', e, 'email_verified', true), now(), now());
  return e;
end $$;

-- ——— Cómo usa la app cada uno: aparato, versión y último envío. Ni dirección, ni ubicación, ni nada de salud ———
create table if not exists privado.instalaciones (
  perfil_id uuid not null references public.perfiles (id) on delete cascade, dispositivo uuid not null,
  modo text not null check (modo in ('instalada', 'navegador', 'nativa')), sistema text not null check (sistema in ('ios', 'android', 'ordenador')),
  version text not null check (char_length(version) <= 20), avisos text not null check (avisos in ('si', 'no', 'bloqueado', 'no-puede', 'desconocido')),
  pendientes int not null default 0 check (pendientes between 0 and 100000), fallo text check (char_length(fallo) <= 60),
  primera timestamptz not null default now(), ultima timestamptz not null default now(), sinc timestamptz, primary key (perfil_id, dispositivo)
);
create table if not exists privado.arranques (perfil_id uuid primary key references public.perfiles (id) on delete cascade, tutorial timestamptz, listo timestamptz);
-- Con qué forma de datos trabaja el servidor. Solo sube si una versión vieja ya no puede entenderse con él.
create table if not exists privado.contrato (uno boolean primary key default true check (uno), minimo int not null default 1);
insert into privado.contrato default values on conflict do nothing;
alter table privado.instalaciones enable row level security; alter table privado.arranques enable row level security; alter table privado.contrato enable row level security;

create or replace function public.latido(datos jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if not exists (select 1 from public.perfiles where id = u) then raise exception 'Sin permiso' using errcode = '42501'; end if;
  insert into privado.instalaciones as t (perfil_id, dispositivo, modo, sistema, version, avisos, pendientes, fallo, sinc)
  values (u, (datos ->> 'dispositivo')::uuid, datos ->> 'modo', datos ->> 'sistema', left(datos ->> 'version', 20), coalesce(datos ->> 'avisos', 'desconocido'), least(greatest(coalesce((datos ->> 'pendientes')::int, 0), 0), 100000), left(datos ->> 'fallo', 60), case when (datos ->> 'sinc')::boolean then now() end)
  on conflict (perfil_id, dispositivo) do update set modo = excluded.modo, sistema = excluded.sistema, version = excluded.version, avisos = excluded.avisos, pendientes = excluded.pendientes, fallo = excluded.fallo, ultima = now(), sinc = coalesce(excluded.sinc, t.sinc);
  delete from privado.instalaciones where perfil_id = u and dispositivo in (select dispositivo from privado.instalaciones where perfil_id = u order by ultima desc offset 10);
  if (datos ->> 'tutorial')::boolean or (datos ->> 'listo')::boolean then
    insert into privado.arranques as r (perfil_id, tutorial, listo) values (u, case when (datos ->> 'tutorial')::boolean then now() end, case when (datos ->> 'listo')::boolean then now() end)
    on conflict (perfil_id) do update set tutorial = coalesce(r.tutorial, excluded.tutorial), listo = coalesce(r.listo, excluded.listo);
  end if;
  return jsonb_build_object('contrato', (select minimo from privado.contrato));
end $$;
create or replace function privado.uso_de(p uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p, 'activada', (select creado from public.perfiles where id = p), 'tutorial', a.tutorial, 'listo', a.listo, 'avisos', (select count(*) from privado.moviles m where m.perfil_id = p),
    'invitacion', (select jsonb_build_object('creada', i.creada, 'enviada', i.enviada, 'abierta', i.abierta, 'usada', i.usada) from public.invitaciones i where i.usada_por = p order by i.usada desc limit 1),
    'actividad', (select to_timestamp(max(r.at) / 1000.0) from public.registros r where r.atleta_id = p and r.autor = p),
    'aparatos', (select coalesce(jsonb_agg(to_jsonb(t) - 'perfil_id' order by t.ultima desc), '[]') from privado.instalaciones t where t.perfil_id = p))
  from (select 1) x left join privado.arranques a on a.perfil_id = p $$;
create or replace function public.uso_clientes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare y public.perfiles := privado.yo();
begin
  if y.rol is distinct from 'preparador' then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(privado.uso_de(p.id)), '[]') from public.perfiles p where p.preparador_id = y.id);
end $$;
create or replace function public.mi_uso() returns jsonb language sql stable security definer set search_path = '' as $$ select privado.uso_de(auth.uid()) where auth.uid() is not null $$;
create or replace function public.olvidar_aparato(aparato uuid) returns void language sql security definer set search_path = '' as $$ delete from privado.instalaciones where perfil_id = auth.uid() and dispositivo = aparato $$;

revoke execute on function privado.quien_llama(), privado.corto_nuevo(), privado.invitacion_de(text), privado.al_registrarse(), privado.uso_de(uuid) from public, anon, authenticated;
revoke execute on function public.mirar_invitacion(text, boolean), public.nueva_invitacion(text, jsonb), public.renovar_invitacion(uuid), public.marcar_invitacion(uuid, boolean), public.latido(jsonb), public.uso_clientes(), public.mi_uso(), public.olvidar_aparato(uuid), public.crear_cuenta(text, text, text) from public, anon, authenticated;
grant execute on function public.mirar_invitacion(text, boolean), public.crear_cuenta(text, text, text) to anon, authenticated;
grant execute on function public.nueva_invitacion(text, jsonb), public.renovar_invitacion(uuid), public.marcar_invitacion(uuid, boolean), public.latido(jsonb), public.uso_clientes(), public.mi_uso(), public.olvidar_aparato(uuid) to authenticated;

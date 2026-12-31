-- Vuelta atrás de 20270104000001_instalacion.sql. No borra cuentas ni datos de clientes; se pierde el historial de aparatos y los códigos cortos que estuvieran vivos.
begin;
drop function if exists public.mirar_invitacion(text, boolean), public.nueva_invitacion(text, jsonb), public.renovar_invitacion(uuid), public.marcar_invitacion(uuid, boolean), public.latido(jsonb), public.uso_clientes(), public.mi_uso(), public.olvidar_aparato(uuid), privado.uso_de(uuid);
create or replace function privado.al_registrarse() returns trigger language plpgsql security definer set search_path = '' as $$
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
create or replace function public.crear_cuenta(codigo text, correo text, clave text) returns text language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(correo, ''))); u uuid := gen_random_uuid();
begin
  if not exists (select 1 from public.invitaciones i where i.codigo_hash = privado.huella(crear_cuenta.codigo) and i.usada is null and i.caduca > now()) then raise exception 'INVITACION_NO_VALIDA'; end if;
  if char_length(coalesce(clave, '')) < 10 then raise exception 'La contraseña necesita al menos 10 caracteres'; end if;
  if octet_length(clave) > 72 then raise exception 'La contraseña es demasiado larga'; end if;
  if e !~ '@' then
    if e !~ '^[a-z0-9._-]{3,30}$' then raise exception 'El usuario lleva entre 3 y 30 letras o números, sin espacios ni acentos'; end if;
    e := e || '@sayago.invalid';
  elsif char_length(e) > 200 or e !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Ese correo no parece válido'; end if;
  if exists (select 1 from auth.users where email = e) then raise exception 'Ese usuario o correo ya tiene una cuenta. Elige otro o entra con ella'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', u, 'authenticated', 'authenticated', e, extensions.crypt(clave, extensions.gen_salt('bf', 10)), now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('codigo', codigo), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
  values (gen_random_uuid(), u, u::text, 'email', jsonb_build_object('sub', u::text, 'email', e, 'email_verified', true), now(), now());
  return e;
end $$;
drop function if exists privado.invitacion_de(text), privado.corto_nuevo(), privado.quien_llama();
drop table if exists privado.activaciones, privado.intentos, privado.instalaciones, privado.arranques, privado.contrato;
alter table public.invitaciones drop column if exists abierta, drop column if exists enviada, drop column if exists renovada;
commit;

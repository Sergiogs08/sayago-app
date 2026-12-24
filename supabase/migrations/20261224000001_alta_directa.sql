-- Alta con invitación sin depender del correo de confirmación de Supabase, que en el plan gratuito no llega a cualquiera.
-- La puerta es la misma: sin un código válido y sin usar no se crea nada (además lo vuelve a comprobar privado.al_registrarse).
create function public.crear_cuenta(codigo text, correo text, clave text) returns text language plpgsql security definer set search_path = '' as $$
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
revoke execute on function public.crear_cuenta(text, text, text) from public;
grant execute on function public.crear_cuenta(text, text, text) to anon, authenticated;

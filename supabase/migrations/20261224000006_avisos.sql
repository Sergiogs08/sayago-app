-- Avisos en el móvil (Web Push). La base de datos apunta a quién avisar y despierta a la función `avisar`, que cifra y envía.
-- Los textos no llevan datos de salud ni el contenido del mensaje: se ven con el móvil bloqueado.
create extension if not exists pg_net with schema extensions;

create table privado.moviles (
  endpoint text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 80 and 100), auth text not null check (char_length(auth) between 20 and 30),
  creado timestamptz not null default now()
);
create index on privado.moviles (perfil_id);
create table privado.cola_avisos (id bigint generated always as identity primary key, perfil_id uuid not null references public.perfiles (id) on delete cascade, datos jsonb not null, creado timestamptz not null default now());
create index on privado.cola_avisos (perfil_id);
-- una sola fila: las claves las crea la propia función la primera vez y no salen de aquí
create table privado.claves_avisos (uno boolean primary key default true check (uno), publica text not null, privada text not null);
create table privado.opciones (clave text primary key, valor text not null); -- 'avisar': dirección de la función
alter table privado.moviles enable row level security; alter table privado.cola_avisos enable row level security; alter table privado.claves_avisos enable row level security; alter table privado.opciones enable row level security;

create function privado.avisa(_a uuid, _tema text, _titulo text, _texto text, _ir text) returns void language plpgsql security definer set search_path = '' as $$
declare dir text;
begin
  if _a is null or not exists (select 1 from privado.moviles where perfil_id = _a) then return; end if;
  insert into privado.cola_avisos (perfil_id, datos) values (_a, jsonb_build_object('tema', _tema, 'titulo', _titulo, 'texto', _texto, 'ir', _ir));
  select valor into dir from privado.opciones where clave = 'avisar';
  if dir is not null then perform net.http_post(url := dir, body := '{}'::jsonb); end if;
exception when others then null; -- un aviso que falla nunca impide guardar
end $$;
create function privado.nombre_corto(_id uuid) returns text language sql stable security definer set search_path = '' as $$ select split_part(nombre, ' ', 1) from public.perfiles where id = _id $$;

create function privado.al_escribir() returns trigger language plpgsql security definer set search_path = '' as $$
declare prep uuid;
begin
  select preparador_id into prep from public.perfiles where id = new.atleta_id;
  if new.autor_id = new.atleta_id then perform privado.avisa(prep, 'mensaje-' || new.atleta_id, privado.nombre_corto(new.atleta_id), case when new.adjunto is null then 'Te ha escrito.' else 'Te ha enviado un archivo.' end, '/equipo/' || new.atleta_id || '/mensajes');
  else perform privado.avisa(new.atleta_id, 'mensaje', privado.nombre_corto(new.autor_id), case when new.adjunto is null then 'Te ha escrito.' else 'Te ha enviado un archivo.' end, '/mensajes'); end if;
  return new;
exception when others then return new;
end $$;
create trigger aviso_mensaje after insert on public.mensajes for each row execute function privado.al_escribir();

create function privado.al_registrar() returns trigger language plpgsql security definer set search_path = '' as $$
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
  end if;
  return new;
exception when others then return new;
end $$;
create trigger aviso_registro after insert or update on public.registros for each row when (new.atleta_id is not null and new.clase in ('plan', 'respuesta', 'revision', 'inicial')) execute function privado.al_registrar();

-- quien cambia la contraseña cierra la sesión en los demás móviles: tampoco deben seguir recibiendo avisos (el suyo se vuelve a apuntar solo)
create function privado.al_cambiar_clave() returns trigger language plpgsql security definer set search_path = '' as $$ begin delete from privado.moviles where perfil_id = new.id; return new; end $$;
create trigger clave_cambiada after update of encrypted_password on auth.users for each row when (old.encrypted_password is distinct from new.encrypted_password) execute function privado.al_cambiar_clave();

-- ——— Lo que usa la app ———
create function public.clave_avisos() returns text language sql stable security definer set search_path = '' as $$ select publica from privado.claves_avisos $$;
create function public.activar_avisos(endpoint text, p256dh text, auth text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  -- el mismo móvil puede cambiar de cuenta: manda la última. Y diez por persona bastan
  insert into privado.moviles as m (endpoint, perfil_id, p256dh, auth) values (activar_avisos.endpoint, auth.uid(), activar_avisos.p256dh, activar_avisos.auth)
    on conflict on constraint moviles_pkey do update set perfil_id = excluded.perfil_id, p256dh = excluded.p256dh, auth = excluded.auth, creado = now();
  delete from privado.moviles m where m.perfil_id = auth.uid() and m.endpoint not in (select q.endpoint from privado.moviles q where q.perfil_id = auth.uid() order by q.creado desc limit 10);
end $$;
create function public.quitar_avisos(endpoint text) returns void language sql security definer set search_path = '' as $$ delete from privado.moviles m where m.endpoint = quitar_avisos.endpoint and m.perfil_id = auth.uid() $$;

-- ——— Lo que usa la función, solo con la clave de servicio ———
create function public.avisos_claves(publica text default null, privada text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if publica is not null then insert into privado.claves_avisos (publica, privada) values (avisos_claves.publica, avisos_claves.privada) on conflict do nothing; end if;
  return (select jsonb_build_object('publica', c.publica, 'privada', c.privada) from privado.claves_avisos c);
end $$;
create function public.avisos_tomar() returns table (endpoint text, p256dh text, auth text, datos jsonb) language sql volatile security definer set search_path = '' as $$
  with q as (delete from privado.cola_avisos c where c.id in (select id from privado.cola_avisos order by id limit 200 for update skip locked) returning c.perfil_id, c.datos, c.creado)
  select m.endpoint, m.p256dh, m.auth, q.datos from q join privado.moviles m using (perfil_id) where q.creado > now() - interval '1 day' $$;
create function public.avisos_caducados(endpoints text[]) returns void language sql security definer set search_path = '' as $$ delete from privado.moviles m where m.endpoint = any (endpoints) $$;

revoke execute on function public.clave_avisos(), public.activar_avisos(text, text, text), public.quitar_avisos(text), public.avisos_claves(text, text), public.avisos_tomar(), public.avisos_caducados(text[]) from public, anon, authenticated;
grant execute on function public.clave_avisos(), public.activar_avisos(text, text, text), public.quitar_avisos(text) to authenticated;
grant execute on function public.avisos_claves(text, text), public.avisos_tomar(), public.avisos_caducados(text[]) to service_role;
revoke execute on all functions in schema privado from public, anon;

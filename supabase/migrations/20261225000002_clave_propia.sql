-- Las cuentas que nacen con el usuario por contraseña tienen que ponerse una propia antes de guardar datos de salud.
create table privado.claves_provisionales (perfil_id uuid primary key references public.perfiles (id) on delete cascade);
alter table privado.claves_provisionales enable row level security;
insert into privado.claves_provisionales select p.id from public.perfiles p join auth.users u on u.id = p.id
  where u.encrypted_password = extensions.crypt(split_part(u.email, '@', 1), u.encrypted_password);

create or replace function privado.al_cambiar_clave() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from privado.moviles where perfil_id = new.id; delete from privado.claves_provisionales where perfil_id = new.id; return new; end $$;

create function public.clave_provisional() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from privado.claves_provisionales where perfil_id = auth.uid()) $$;
revoke execute on function public.clave_provisional() from public, anon, authenticated;
grant execute on function public.clave_provisional() to authenticated;

create or replace function public.aceptar_consentimiento(version text, texto_sha256 text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if privado.yo() is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if public.clave_provisional() then raise exception 'CLAVE_PROVISIONAL'; end if;
  if public.ver_responsable() is null then raise exception 'Tu preparador aún no ha indicado quién es el responsable de los datos'; end if;
  update public.consentimientos set retirado = now() where perfil_id = auth.uid() and retirado is null;
  insert into public.consentimientos (perfil_id, version, texto_sha256, responsable) values (auth.uid(), version, texto_sha256, public.ver_responsable());
  perform pg_advisory_xact_lock(hashtextextended(privado.mi_preparador()::text, 7));
  update public.registros set seq = nextval('privado.orden_cambios') where atleta_id = auth.uid(); -- vuelven a enviarse a quien los había perdido
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (auth.uid(), privado.mi_preparador());
end $$;

-- La contraseña provisional deja de bloquear el permiso: cambiarla se propone en Ajustes, no se exige al entrar.
create or replace function public.aceptar_consentimiento(version text, texto_sha256 text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if privado.yo() is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if public.ver_responsable() is null then raise exception 'Tu preparador aún no ha indicado quién es el responsable de los datos'; end if;
  update public.consentimientos set retirado = now() where perfil_id = auth.uid() and retirado is null;
  insert into public.consentimientos (perfil_id, version, texto_sha256, responsable) values (auth.uid(), version, texto_sha256, public.ver_responsable());
  perform pg_advisory_xact_lock(hashtextextended(privado.mi_preparador()::text, 7));
  update public.registros set seq = nextval('privado.orden_cambios') where atleta_id = auth.uid(); -- vuelven a enviarse a quien los había perdido
  update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id in (auth.uid(), privado.mi_preparador());
end $$;

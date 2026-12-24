-- Vídeos, fotos y notas de voz del chat. Almacén privado: una carpeta por atleta, que solo abren él y su preparador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('envios', 'envios', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/webp', 'audio/mp4', 'audio/webm']) on conflict (id) do nothing;

create function privado.carpeta(nombre text) returns uuid language sql immutable set search_path = '' as
$$ select case when nombre ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f-]{36}\.[a-z0-9]{2,4}$' then split_part(nombre, '/', 1)::uuid end $$;
grant execute on function privado.carpeta(text) to authenticated;

-- Lo propio se puede ver y borrar siempre, también tras retirar el permiso; el preparador, solo mientras exista
create policy "envíos de mi conversación" on storage.objects for select to authenticated
  using (bucket_id = 'envios' and (privado.carpeta(name) = (select auth.uid()) or privado.accede(privado.carpeta(name))));
create policy "envío a mi conversación" on storage.objects for insert to authenticated
  with check (bucket_id = 'envios' and privado.accede(privado.carpeta(name)));
create policy "borro envíos de mi conversación" on storage.objects for delete to authenticated
  using (bucket_id = 'envios' and (privado.carpeta(name) = (select auth.uid()) or privado.es_mi_cliente(privado.carpeta(name))));

alter table public.mensajes add column adjunto jsonb, add column editado timestamptz;
alter table public.mensajes drop constraint mensajes_texto_check;
alter table public.mensajes add constraint mensajes_texto_check check (char_length(texto) <= 4000 and (adjunto is not null or char_length(btrim(texto)) >= 1));

drop function public.enviar_mensaje(uuid, uuid, text);
create function public.enviar_mensaje(id uuid, atleta uuid, texto text, adjunto jsonb default null) returns void language plpgsql security definer set search_path = '' as $$
declare j jsonb := nullif(enviar_mensaje.adjunto, 'null');
begin
  if not privado.accede(atleta) then raise exception 'Sin permiso en esta conversación' using errcode = '42501'; end if;
  if j is not null and (jsonb_typeof(j) <> 'object' or coalesce(j ->> 'tipo', '') not in ('video', 'foto', 'audio') or pg_column_size(j) > 24000
    or privado.carpeta(j ->> 'ruta') is distinct from atleta or split_part(split_part(j ->> 'ruta', '/', 2), '.', 1) <> enviar_mensaje.id::text
    or not exists (select 1 from storage.objects o where o.bucket_id = 'envios' and o.name = j ->> 'ruta')) then raise exception 'El archivo del mensaje no es válido'; end if;
  insert into public.mensajes (id, atleta_id, autor_id, texto, adjunto) values (enviar_mensaje.id, atleta, auth.uid(), btrim(coalesce(enviar_mensaje.texto, '')), j) on conflict do nothing;
end $$;

/* Deja el mensaje sin su archivo. Quien lo envió o el preparador, cuando quieran; cualquiera de los dos, pasados 60 días. */
create function public.borrar_adjunto(mensaje uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.mensajes m set adjunto = (m.adjunto - 'mini') || '{"borrado": true}', editado = now()
    where m.id = mensaje and m.adjunto is not null and not m.adjunto ? 'borrado' and privado.accede(m.atleta_id)
      and (m.autor_id = auth.uid() or privado.es_mi_cliente(m.atleta_id) or m.creado < now() - interval '60 days');
end $$;
revoke execute on function public.enviar_mensaje(uuid, uuid, text, jsonb), public.borrar_adjunto(uuid) from public, anon;
grant execute on function public.enviar_mensaje(uuid, uuid, text, jsonb), public.borrar_adjunto(uuid) to authenticated;

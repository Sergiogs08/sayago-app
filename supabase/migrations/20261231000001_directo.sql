-- Ver una serie juntos: un canal privado de tiempo real por persona, `directo:<id del atleta>`. Solo entran ella y su preparador, y solo con el
-- permiso de los vídeos de técnica. No guarda nada: por el canal pasan la posición del vídeo, los trazos y el puntero mientras los dos están dentro.
create function privado.en_directo(tema text) returns boolean language sql stable security definer set search_path = '' as $$
  select case when tema ~ '^directo:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then privado.accede(substr(tema, 9)::uuid) and privado.permiso(substr(tema, 9)::uuid) >= 6 else false end $$;
revoke all on function privado.en_directo(text) from public, anon;
grant execute on function privado.en_directo(text) to authenticated;
create policy "oigo mi directo" on realtime.messages for select to authenticated using (extension in ('broadcast', 'presence') and (select privado.en_directo(realtime.topic())));
create policy "hablo en mi directo" on realtime.messages for insert to authenticated with check (extension in ('broadcast', 'presence') and (select privado.en_directo(realtime.topic())));

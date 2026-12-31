-- Quien entra con la contraseña provisional que le dieron no ve ni guarda nada hasta ponerse una propia: ni sus datos ni, si es preparador, los de sus clientes.
-- Se aplica en las funciones por las que pasa todo (leer, sincronizar, archivos, copias y exportaciones), no solo en la pantalla.
-- No cambia ninguna contraseña ni cierra ninguna sesión. Al poner una propia se abre todo solo. Se puede repetir. Vuelta atrás: supabase/reversion/20270103_clave_obligada.sql
create or replace function privado.clave_propia() returns boolean language sql stable security definer set search_path = '' as $$ select not exists (select 1 from privado.claves_provisionales c where c.perfil_id = (select auth.uid())) $$;
revoke execute on function privado.clave_propia() from public, anon, authenticated;
grant execute on function privado.clave_propia() to authenticated; -- la usan las políticas de lectura

do $clave$
declare f text;
  -- cambia el texto de una función una sola vez, y se para si no es la que se espera
  r record;
begin
  for r in select * from (values
    ('privado.yo()', 'where p.id = (select auth.uid())', 'where p.id = (select auth.uid()) and privado.clave_propia()'),
    ('privado.es_mi_cliente(uuid)', 'p.preparador_id = (select auth.uid()))', 'p.preparador_id = (select auth.uid())) and privado.clave_propia()'),
    ('privado.accede(uuid)', 'and privado.consiente(a)', 'and privado.consiente(a) and privado.clave_propia()'),
    ('privado.mis_atletas()', 'and c.retirado is null)', 'and c.retirado is null) and privado.clave_propia()'),
    ('public.sincronizar(bigint, jsonb)', E'begin\n  if y.id is null then', E'begin\n  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n  if y.id is null then'),
    ('privado.visible(uuid, uuid, text, jsonb)', 'when atleta is null then espacio', 'when not privado.clave_propia() then false when atleta is null then espacio'),
    ('public.exportar_cliente(uuid)', E'begin\n  if not (soy', E'begin\n  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n  if not (soy'),
    ('public.eliminar_cliente(uuid)', E'begin\n  select * into p', E'begin\n  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n  select * into p')
  ) q (cual, busca, pon) loop
    f := pg_get_functiondef(r.cual::regprocedure);
    if position('clave_propia' in f) = 0 then
      if (length(f) - length(replace(f, r.busca, ''))) <> length(r.busca) then raise exception '% ha cambiado: revisar a mano', r.cual; end if;
      execute replace(f, r.busca, r.pon);
    end if;
  end loop;
  -- los archivos privados: también los propios
  for r in select policyname, qual, with_check from pg_policies where schemaname = 'storage' and tablename = 'objects' and coalesce(qual, with_check) ~ '(envios|fotos|tecnica|videos)' and coalesce(qual, with_check) !~ 'clave_propia' loop
    if r.qual is not null then execute format('alter policy %I on storage.objects using ((select privado.clave_propia()) and (%s))', r.policyname, r.qual); end if;
    if r.with_check is not null then execute format('alter policy %I on storage.objects with check ((select privado.clave_propia()) and (%s))', r.policyname, r.with_check); end if;
  end loop;
end $clave$;
drop policy if exists "yo, mis clientes y mi preparador" on public.perfiles;
create policy "yo, mis clientes y mi preparador" on public.perfiles for select to authenticated using (id = (select auth.uid()) or ((select privado.clave_propia()) and (preparador_id = (select auth.uid()) or id = (select privado.mi_preparador()))));
drop policy if exists "mis invitaciones" on public.invitaciones;
create policy "mis invitaciones" on public.invitaciones for select to authenticated using (preparador_id = (select auth.uid()) and (select privado.clave_propia()));
drop policy if exists "mi registro de actividad" on public.auditoria;
create policy "mi registro de actividad" on public.auditoria for select to authenticated using (preparador_id = (select auth.uid()) and (select privado.clave_propia()));

/* La propia no puede ser otra vez el usuario: es lo primero que se prueba */
create or replace function privado.al_cambiar_clave() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password = extensions.crypt(split_part(new.email, '@', 1), new.encrypted_password) then raise exception 'La contraseña no puede ser tu usuario ni tu correo'; end if;
  delete from privado.moviles where perfil_id = new.id; delete from privado.claves_provisionales where perfil_id = new.id; return new;
end $$;
revoke execute on function privado.al_cambiar_clave() from public, anon, authenticated;

-- Vuelta atrás de 20270103000001_clave_obligada.sql. No toca datos ni contraseñas.
begin;
do $$ declare f text; r record; begin
  for r in select * from (values ('privado.yo()', ' and privado.clave_propia()'), ('privado.es_mi_cliente(uuid)', ' and privado.clave_propia()'), ('privado.accede(uuid)', ' and privado.clave_propia()'), ('privado.mis_atletas()', ' and privado.clave_propia()'), ('privado.visible(uuid, uuid, text, jsonb)', 'when not privado.clave_propia() then false '),
    ('public.sincronizar(bigint, jsonb)', E'  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n'), ('public.exportar_cliente(uuid)', E'  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n'), ('public.eliminar_cliente(uuid)', E'  if not privado.clave_propia() then raise exception ''CLAVE_PROVISIONAL'' using errcode = ''42501''; end if;\n')) q (cual, quita) loop
    f := replace(pg_get_functiondef(r.cual::regprocedure), r.quita, ''); if f ~ 'clave_propia' then raise exception '% ha cambiado: revisar a mano', r.cual; end if; execute f;
  end loop;
  for r in select policyname, qual, with_check from pg_policies where schemaname = 'storage' and tablename = 'objects' and coalesce(qual, with_check) ~ 'clave_propia' loop
    if r.qual is not null then execute format('alter policy %I on storage.objects using (%s)', r.policyname, regexp_replace(r.qual, '^\(\( SELECT privado\.clave_propia\(\) AS clave_propia\) AND (.*)\)$', '\1')); end if;
    if r.with_check is not null then execute format('alter policy %I on storage.objects with check (%s)', r.policyname, regexp_replace(r.with_check, '^\(\( SELECT privado\.clave_propia\(\) AS clave_propia\) AND (.*)\)$', '\1')); end if;
  end loop;
end $$;
drop policy "yo, mis clientes y mi preparador" on public.perfiles;
create policy "yo, mis clientes y mi preparador" on public.perfiles for select to authenticated using (id = (select auth.uid()) or preparador_id = (select auth.uid()) or id = (select privado.mi_preparador()));
drop policy "mis invitaciones" on public.invitaciones;
create policy "mis invitaciones" on public.invitaciones for select to authenticated using (preparador_id = (select auth.uid()));
drop policy "mi registro de actividad" on public.auditoria;
create policy "mi registro de actividad" on public.auditoria for select to authenticated using (preparador_id = (select auth.uid()));
create or replace function privado.al_cambiar_clave() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from privado.moviles where perfil_id = new.id; delete from privado.claves_provisionales where perfil_id = new.id; return new; end $$;
drop function privado.clave_propia();
commit;

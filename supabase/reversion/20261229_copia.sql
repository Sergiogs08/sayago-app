-- Copia dentro de la propia base, antes de aplicar 20261229120000_estudio.sql y 20261230000001_arena.sql.
-- Nadie de la app puede leerla: el esquema no se expone ni tiene permisos. Lleva datos de salud: bórrala cuando la versión nueva esté asentada.
-- No incluye las contraseñas (auth) ni los archivos subidos: las migraciones no los tocan.
create schema respaldo_20261229;
revoke all on schema respaldo_20261229 from public, anon, authenticated;
do $$ declare t record; begin
  for t in select n.nspname, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'privado') and c.relkind = 'r' loop
    execute format('create table respaldo_20261229.%I as table %I.%I', t.nspname || '__' || t.relname, t.nspname, t.relname);
  end loop;
end $$;
create table respaldo_20261229.funciones as select n.nspname esquema, p.proname nombre, pg_get_function_identity_arguments(p.oid) args, md5(p.prosrc) huella, pg_get_functiondef(p.oid) def
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'privado') and p.prokind = 'f';
create table respaldo_20261229.reglas as select conname nombre, pg_get_constraintdef(oid) def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
revoke all on all tables in schema respaldo_20261229 from public, anon, authenticated;

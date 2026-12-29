-- Deshace 20261230000001_arena.sql y 20261229120000_estudio.sql usando la copia. Todo o nada.
-- Se para si ya hay registros de las clases nuevas: entonces hay que decidir qué se hace con ellos, no borrarlos aquí.
-- Primero se vuelve a publicar la web anterior. El almacén «tecnica» se queda, vacío y sin reglas: Supabase no deja borrarlo por SQL.
begin;
do $$ begin if exists (select 1 from public.registros where clase in ('toma', 'correccion', 'acuse', 'evaluacion', 'pasaporte', 'eco', 'cine', 'reconocimiento', 'vitrina')) then raise exception 'Ya hay registros de las clases nuevas'; end if; end $$;
select cron.unschedule('recuerda-la-tecnica');
drop trigger if exists avisa_arena on public.registros;
drop trigger if exists vale_arena on public.registros;
drop trigger if exists aviso_estudio on public.registros;
drop trigger if exists vigila_estudio on public.registros;
drop function if exists privado.avisa_arena(), privado.vale_arena(), privado.avisa_estudio(), privado.vigila_estudio(), privado.recordar_tecnica(timestamptz), public.uso_estudio();
drop table if exists privado.recordatorios_tecnica;
drop policy if exists "técnica mía, de mi cliente o voz de mi preparador" on storage.objects;
drop policy if exists "subo técnica" on storage.objects;
drop policy if exists "borro técnica" on storage.objects;
do $$ declare f record; begin
  for f in select def from respaldo_20261229.funciones where nombre in ('aplicar', 'visible', 'sincronizar', 'exportar_cliente') loop execute f.def; end loop;
  alter table public.registros drop constraint registros_clase_check;
  execute 'alter table public.registros add constraint registros_clase_check ' || (select def from respaldo_20261229.reglas);
end $$;
commit;

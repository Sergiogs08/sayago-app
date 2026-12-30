-- Vuelta atrás de 20261231000002_deporte.sql. NO borra datos: si ya hay registros de las clases nuevas, se para y lo dice.
-- Para retirar solo la web basta con publicar la versión anterior: estas clases le son indiferentes.
begin;
do $$ declare n int; begin
  select count(*) into n from public.registros where clase in ('actividad', 'marca', 'convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion');
  if n > 0 then raise exception 'Hay % registros de preparación híbrida. Expórtalos y decide qué hacer con ellos antes de volver atrás.', n; end if;
end $$;
drop trigger if exists avisa_deporte on public.registros; drop trigger if exists vigila_deporte on public.registros;
do $$ declare f text := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure); def text; begin
  f := replace(f, ', ''marca'', ''actividad'')', ')');
  f := replace(f, '(''marca'', ''actividad'', ''convocatoria'', ''referencia'', ''temporada'', ''ajuste'', ''autorizacion'', ''nota'',', '(''nota'',');
  f := replace(f, '''acuse'', ''actividad'')', '''acuse'')');
  f := regexp_replace(f, 'elsif _clase = ''marca'' then _datos := privado\.con_visto[^\n]*\n\s*', '');
  f := regexp_replace(f, '\n\s*elsif _clase = ''actividad'' and not p\.borrado then _datos := privado\.unir_actividad\(p\.datos, _datos\);', '');
  f := replace(f, ' and not jsonb_path_exists(p.datos, ''$.contenido.otras[*].id'')', '');
  if f ~ 'actividad|con_visto' then raise exception 'privado.aplicar ha cambiado: revisar a mano'; end if;
  execute f;
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  alter table public.registros drop constraint registros_clase_check;
  execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(m[1]), ', ' order by m[1]) from regexp_matches(def, '''(\w+)''', 'g') m where m[1] not in ('actividad', 'marca', 'convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion')) || '))';
end $$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;
drop function if exists privado.avisa_deporte(), privado.vigila_deporte(), privado.unir_actividad(jsonb, jsonb), privado.con_visto(jsonb, jsonb, text);
commit;

-- Vuelta atrás de 20270101000001_decidir.sql. NO borra datos: si ya hay reglas o avisos guardados, se para y lo dice.
-- Para apagar solo los avisos automáticos basta con: select cron.unschedule('flujos-del-preparador');
begin;
do $$ declare n int; begin
  select count(*) into n from public.registros where clase in ('regla', 'flujo');
  if n > 0 then raise exception 'Hay % reglas o avisos del preparador. Expórtalos y decide qué hacer con ellos antes de volver atrás.', n; end if;
end $$;
select cron.unschedule('flujos-del-preparador');
drop trigger if exists vigila_regla on public.registros;
do $$ declare f text; def text; begin
  f := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  f := replace(f, E'  if _tipo = ''lote'' then\n    if not privado.consiente(_atleta) then raise exception ''Falta el consentimiento del cliente''; end if;\n    perform privado.aplicar_lote(op, y); return;\n  end if;\n', '');
  f := replace(replace(f, '''plantilla'', ''regla'', ''flujo''))', '''plantilla''))'), '''regla'', ''flujo'', ''nota''', '''nota''');
  if f ~ 'lote|regla' then raise exception 'privado.aplicar ha cambiado: revisar a mano'; end if; execute f;
  execute replace(pg_get_functiondef('privado.visible(uuid, uuid, text, jsonb)'::regprocedure), 'clase not in (''plantilla'', ''regla'', ''flujo'')', 'clase <> ''plantilla''');
  execute replace(pg_get_functiondef('public.sincronizar(bigint, jsonb)'::regprocedure), 'r.clase not in (''plantilla'', ''regla'', ''flujo'')', 'r.clase <> ''plantilla''');
  f := pg_get_functiondef('privado.lo_que_hay(jsonb, uuid)'::regprocedure); f := regexp_replace(f, '  if op ->> ''tipo'' = ''lote'' then return .*? end if;\n', ''); if f ~ 'lote' then raise exception 'privado.lo_que_hay ha cambiado: revisar a mano'; end if; execute f;
  for f in select conname from pg_constraint where conrelid = 'public.registros'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%regla%' and pg_get_constraintdef(oid) like '%atleta_id IS NULL%' and conname <> 'registros_clase_check' loop
    execute format('alter table public.registros drop constraint %I', f); execute format('alter table public.registros add constraint %I check ((clase in (''ejercicio'', ''alimento'', ''video'', ''plantilla'')) = (atleta_id is null))', f);
  end loop;
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  alter table public.registros drop constraint registros_clase_check;
  execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(m[1]), ', ' order by m[1]) from regexp_matches(def, '''(\w+)''', 'g') m where m[1] not in ('regla', 'flujo')) || '))';
end $$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;
drop function if exists privado.enviar_flujos(timestamptz), privado.toca_flujo(uuid, text, int, date), privado.vigila_regla(), privado.aplicar_lote(jsonb, public.perfiles);
drop table if exists privado.flujos_enviados, privado.lotes;
commit;

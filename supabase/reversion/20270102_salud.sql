-- Vuelta atrás de 20270102000001_salud.sql. NO borra datos: si alguien ya ha conectado su móvil, se para y lo dice.
begin;
do $$ declare n int; begin
  select count(*) into n from public.registros where clase in ('salud', 'conexion'); if n > 0 then raise exception 'Hay % registros de Salud y dispositivos. Decide qué hacer con ellos antes de volver atrás.', n; end if;
  select count(*) into n from public.salud_consentimientos; if n > 0 then raise exception 'Hay % permisos de Salud y dispositivos guardados. Son la prueba de lo aceptado: expórtalos antes de volver atrás.', n; end if;
end $$;
select cron.unschedule('salud-caduca');
drop trigger if exists vigila_salud on public.registros;
do $$ declare f text; def text; begin
  f := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  f := replace(replace(f, '''actividad'', ''salud'', ''conexion'') then', '''actividad'') then'), '(p.clase in (''salud'', ''conexion'') and y.id <> _atleta) or (y.rol <> ''preparador'' and p.clase not in (''salud'', ''conexion'', ', '(y.rol <> ''preparador'' and p.clase not in (');
  f := replace(f, 'or p.clase not in (''salud'', ''conexion'', ', 'or p.clase not in ('); if f ~ 'conexion' then raise exception 'privado.aplicar ha cambiado: revisar a mano'; end if; execute f;
  execute replace(pg_get_functiondef('privado.visible(uuid, uuid, text, jsonb)'::regprocedure), 'then clase not in (''salud'', ''conexion'') or privado.comparte_salud(atleta)', 'then true');
  f := pg_get_functiondef('public.sincronizar(bigint, jsonb)'::regprocedure);
  f := replace(f, 'jsonb_agg(case when r.clase in (''salud'', ''conexion'') and r.atleta_id <> y.id and not r.atleta_id = any (con_salud) then privado.fila(r) || ''{"borrado":true,"datos":{}}'' else privado.fila(r) end order by k.seq)', 'jsonb_agg(privado.fila(r) order by k.seq)');
  f := replace(replace(replace(f, ', ''salud'', privado.permiso_salud(f.id)))', '))'), ' con_salud := array(select q from unnest(mios) q where q <> y.id and privado.comparte_salud(q));', ''), ' con_salud uuid[] := ''{}'';', ''); if f ~ 'salud' then raise exception 'sincronizar ha cambiado: revisar a mano'; end if; execute f;
  execute replace(pg_get_functiondef('public.copia_completa()'::regprocedure), ' filter (where r.clase not in (''salud'', ''conexion''))', '');
  execute replace(pg_get_functiondef('privado.copiar(date)'::regprocedure), ' filter (where r.clase not in (''salud'', ''conexion''))', '');
  execute replace(pg_get_functiondef('public.restaurar_copia(jsonb)'::regprocedure), ' where clase not in (''salud'', ''conexion'')', '');
  f := pg_get_functiondef('public.exportar_cliente(uuid)'::regprocedure);
  execute replace(replace(f, ' filter (where soy or r.clase not in (''salud'', ''conexion'') or privado.comparte_salud(atleta))', ''), '''permisos_salud'', (select coalesce(jsonb_agg(to_jsonb(s) order by s.id), ''[]'') from public.salud_consentimientos s where soy and s.perfil_id = atleta), ', '');
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  alter table public.registros drop constraint registros_clase_check;
  execute 'alter table public.registros add constraint registros_clase_check check (clase in (' || (select string_agg(quote_literal(m[1]), ', ' order by m[1]) from regexp_matches(def, '''(\w+)''', 'g') m where m[1] not in ('salud', 'conexion')) || '))';
end $$;
revoke execute on function privado.aplicar(jsonb, public.perfiles), privado.copiar(date) from public, anon, authenticated;
drop function if exists public.salud_consentir(text[], boolean, text, text), public.salud_retirar(boolean), public.salud_llave(text, text), public.salud_subir(text, jsonb), privado.salud_caduca(), privado.salud_mueve(uuid), privado.vigila_salud(), privado.permiso_salud(uuid), privado.comparte_salud(uuid), privado.salud_de(uuid), privado.clave_salud(text);
drop table if exists public.salud_consentimientos, privado.salud_llaves;
commit;

// Esquema mínimo local y reglas de lectura observadas el 27-12-2026. No conectar a producción.
import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
const db = new PGlite()
const id = (n) => '00000000-0000-4000-8000-00000000000' + n
await db.exec(`
create role authenticated;
create schema auth;create schema privado;
create function auth.uid() returns uuid language sql stable as $$ select current_setting('app.uid')::uuid $$;
create table perfiles(id uuid primary key,preparador_id uuid);
create table consentimientos(perfil_id uuid,retirado date);
create table registros(espacio uuid,atleta_id uuid,clase text,datos jsonb);
create table mensajes(atleta_id uuid);
CREATE OR REPLACE FUNCTION privado.consiente(a uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists (select 1 from public.consentimientos c where c.perfil_id = a and c.retirado is null) $function$
;
CREATE OR REPLACE FUNCTION privado.es_mi_cliente(a uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists (select 1 from public.perfiles p where p.id = a and p.preparador_id = (select auth.uid())) $function$
;
CREATE OR REPLACE FUNCTION privado.accede(a uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select a is not null and (a = (select auth.uid()) or privado.es_mi_cliente(a)) and privado.consiente(a) $function$
;
CREATE OR REPLACE FUNCTION privado.mi_preparador()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce(p.preparador_id, p.id) from public.perfiles p where p.id = (select auth.uid()) $function$
;
CREATE OR REPLACE FUNCTION privado.mis_atletas()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p.id from public.perfiles p where (p.id = (select auth.uid()) or p.preparador_id = (select auth.uid())) and exists (select 1 from public.consentimientos c where c.perfil_id = p.id and c.retirado is null) $function$
;
CREATE OR REPLACE FUNCTION privado.visible(espacio uuid, atleta uuid, clase text, datos jsonb)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when atleta is null then espacio = privado.mi_preparador() and (clase <> 'plantilla' or espacio = (select auth.uid()))
    when not privado.accede(atleta) then false
    when atleta <> (select auth.uid()) then true -- su preparador
    when clase in ('nota', 'aplazada') then false
    when clase = 'plan' then datos ->> 'estado' in ('activo', 'anterior')
    else true end $function$
;
alter table mensajes enable row level security;create policy leer on mensajes for select to authenticated using ((atleta_id IN ( SELECT privado.mis_atletas() AS mis_atletas)));
alter table perfiles enable row level security;create policy leer on perfiles for select to authenticated using (((id = ( SELECT auth.uid() AS uid)) OR (preparador_id = ( SELECT auth.uid() AS uid)) OR (id = ( SELECT privado.mi_preparador() AS mi_preparador))));
alter table registros enable row level security;create policy leer on registros for select to authenticated using (privado.visible(espacio, atleta_id, clase, datos));
grant usage on schema auth,privado to authenticated;
grant select on perfiles,registros,mensajes to authenticated;
insert into perfiles values ('${id(1)}',null),('${id(2)}',null),('${id(3)}','${id(1)}'),('${id(4)}','${id(2)}'),('${id(5)}','${id(1)}');
insert into consentimientos select id,null from perfiles where preparador_id is not null;
insert into mensajes select perfil_id from consentimientos;
insert into registros select preparador_id,id,c,'{}' from perfiles cross join unnest(array['dia','nota','aplazada']) c where preparador_id is not null;
insert into registros select preparador_id,id,'plan',jsonb_build_object('estado',c) from perfiles cross join unnest(array['activo','borrador']) c where preparador_id is not null;
set role authenticated;
`)
for (const [n, atletas, perfiles] of [
  [1, [3, 5], [1, 3, 5]],
  [2, [4], [2, 4]],
  [3, [3], [1, 3]],
  [4, [4], [2, 4]],
  [5, [5], [1, 5]],
  [6, [], []],
]) {
  await db.exec("set app.uid='" + id(n) + "'")
  const rows = async (q) => (await db.query('select * from ' + q)).rows
  assert.deepEqual((await rows('perfiles')).map((x) => x.id).sort(), perfiles.map(id))
  assert.deepEqual((await rows('mensajes')).map((x) => x.atleta_id).sort(), atletas.map(id))
  const rs = await rows('registros')
  assert.equal(rs.length, atletas.length * (n < 3 ? 5 : 2))
  assert(rs.every((x) => atletas.map(id).includes(x.atleta_id) && (n < 3 || x.clase === 'dia' || x.datos.estado === 'activo')))
  await assert.rejects(db.exec('insert into registros default values'), (e) => e.code === '42501')
}
await db.exec("reset role;update consentimientos set retirado=current_date;set role authenticated;set app.uid='" + id(1) + "'")
for (const table of ['registros', 'mensajes']) assert.equal((await db.query('select * from ' + table)).rows.length, 0)
console.log('OK RLS 6 identidades, 32 comprobaciones')
await db.close()

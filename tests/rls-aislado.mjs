// Esquema mínimo local y reglas de lectura observadas el 27-12-2026. No conectar a producción.
import { readFileSync } from 'node:fs'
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
// Opcional. Solo definiciones revisadas de las funciones del proyecto.
if (process.argv[2]) {
  await db.exec(String.raw`
reset role;
delete from registros;
update consentimientos set retirado=null;
alter table perfiles add column nombre text default 'Ficticio',add column rol text;
update perfiles set rol=case when preparador_id is null then 'preparador' else 'atleta' end;
alter table consentimientos add column version text default '5';
create sequence privado.orden_cambios;
create table pulsos (perfil_id uuid,seq bigint);
alter table registros add column id text,add column seq bigint default nextval('privado.orden_cambios'),add column borrado boolean default false,add column at bigint,add column autor uuid,add primary key(espacio,id);
${readFileSync(process.argv[2], 'utf8')}
set role authenticated;
`)
  let at = 100
  async function sync(n, op = [], seq = 0) {
    await db.exec("set app.uid='" + id(n) + "'")
    return (await db.query('select public.sincronizar($1,$2) r', [seq, JSON.stringify(op)])).rows[0].r
  }
  const guardar = (clase, datos, atleta = 3) => ({
    tipo: 'guardar',
    clase,
    datos,
    id: clase + '1',
    atletaId: id(atleta),
    at: at++,
    opId: 'q' + at,
  })
  const note = guardar('nota', { texto: 'Prueba', at: '2026-12-27T00:00:00Z' })
  const a = await sync(1, [note])
  assert.equal(a.rechazadas.length, 0)
  assert.equal(a.cambios.length, 1)
  for (const n of [2, 3, 4, 5]) {
    const b = await sync(n, [note])
    assert.equal(b.cambios.length, 0)
    assert.equal(b.rechazadas.length, 1)
    assert.equal(b.rechazadas[0].hay, null)
  }
  const peso = guardar('dia', { peso: 70, m: { peso: 5 }, comidas: {} })
  const b = await sync(3, [peso])
  assert.equal(b.rechazadas.length, 0)
  assert.equal(b.cambios.length, 1)
  const c = await sync(3, [guardar('dia', { agua: 2, m: { agua: 8 }, comidas: {} })], b.seq)
  assert.equal(c.cambios[0].datos.peso, 70)
  assert.equal(c.cambios[0].datos.agua, 2)
  assert.equal((await sync(3, [], c.seq)).cambios.length, 0)
  assert.equal((await sync(1)).cambios.length, 2)
  assert.equal((await sync(2)).cambios.length, 0)
  await db.exec('reset role;update consentimientos set retirado=current_date;set role authenticated')
  assert.equal((await sync(3, [peso])).rechazadas.length, 1)
  console.log('OK RPC')
  if (process.argv.includes('--cola')) {
    const {createInterface}=await import('node:readline')
    await db.exec('reset role;delete from registros;update consentimientos set retirado=null;set role authenticated')
    const perfil={nombre:'Prueba',nivel:'principiante',fase:'mantenimiento',objetivo:'Prueba',alta:'2026-01-01',ritmo:[0,0],volumen:{},activo:true}
    const alta=await sync(1,[{...guardar('atleta',perfil),id:id(3)}])
    assert.equal(alta.rechazadas.length,0)
    console.log('LISTO')
    for await(const linea of createInterface({input:process.stdin})){
      const {desde,operaciones}=JSON.parse(linea)
      console.log(JSON.stringify(await sync(3,operaciones,desde)))
    }
  }
}
await db.close()

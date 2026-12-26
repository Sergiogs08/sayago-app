-- Aguantar muchos clientes. Antes se comprobaba el permiso fila a fila en cada viaje: con 100 clientes de un año, la primera descarga se cortaba por tiempo.
-- Las reglas no cambian: quién ve qué sigue siendo lo mismo que `privado.visible`, pero la pregunta «¿es mío y consiente?» se hace una vez por persona.

/* Yo, o mis clientes, mientras haya consentimiento */
create function privado.mis_atletas() returns setof uuid language sql stable security definer set search_path = '' as $$
  select p.id from public.perfiles p where (p.id = (select auth.uid()) or p.preparador_id = (select auth.uid())) and exists (select 1 from public.consentimientos c where c.perfil_id = p.id and c.retirado is null) $$;
revoke execute on function privado.mis_atletas() from public, anon;
grant execute on function privado.mis_atletas() to authenticated;

drop policy "mi conversación" on public.mensajes;
create policy "mi conversación" on public.mensajes for select to authenticated using (atleta_id in (select privado.mis_atletas()));

/* Un registro tal y como viaja a la app */
create function privado.fila(r public.registros) returns jsonb language sql immutable set search_path = '' as
$$ select jsonb_build_object('clase', r.clase, 'id', r.id, 'atletaId', r.atleta_id, 'datos', r.datos, 'borrado', r.borrado, 'at', r.at, 'autor', r.autor, 'seq', r.seq) $$;

/* Lo que había de verdad en el sitio de una operación rechazada, si quien la envió puede verlo: la app lo repone sin volver a descargarlo todo */
create function privado.lo_que_hay(op jsonb, org uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r public.registros;
begin
  select * into r from public.registros q where q.espacio = coalesce(nullif(op ->> 'atletaId', '')::uuid, org) and q.id = op ->> 'id';
  if r.id is null or not privado.visible(r.espacio, r.atleta_id, r.clase, r.datos) then return null; end if;
  return privado.fila(r);
exception when others then return null;
end $$;
revoke execute on function privado.fila(public.registros), privado.lo_que_hay(jsonb, uuid) from public, anon, authenticated;

create or replace function public.sincronizar(desde bigint, operaciones jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
declare y public.perfiles := privado.yo(); org uuid; op jsonb; mal jsonb := '[]'; res jsonb; fin bigint; n int; tope constant int := 800; tocados uuid[] := '{}'; mios uuid[];
begin
  if y.id is null then raise exception 'Sin cuenta' using errcode = '42501'; end if;
  if jsonb_typeof(operaciones) <> 'array' or jsonb_array_length(operaciones) > 200 then raise exception 'Envío no válido'; end if;
  org := coalesce(y.preparador_id, y.id);
  -- Ordena los cambios de un mismo equipo. Quien solo lee espera a quien escribe, pero no a los demás que leen.
  if jsonb_array_length(operaciones) = 0 then perform pg_advisory_xact_lock_shared(hashtextextended(org::text, 7)); else perform pg_advisory_xact_lock(hashtextextended(org::text, 7)); end if;
  for op in select * from jsonb_array_elements(operaciones) loop
    begin
      perform privado.aplicar(op, y);
      tocados := tocados || coalesce(nullif(op ->> 'atletaId', '')::uuid, org);
    exception when others then
      mal := mal || jsonb_build_object('opId', op ->> 'opId', 'id', op ->> 'id', 'motivo', case when sqlstate = 'P0001' then sqlerrm else 'El dato no es válido' end, 'hay', privado.lo_que_hay(op, org));
    end;
  end loop;
  if cardinality(tocados) > 0 then
    if y.rol = 'atleta' then update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = org;
    else update public.pulsos set seq = nextval('privado.orden_cambios') where perfil_id = any (tocados) or (org = any (tocados) and perfil_id in (select id from public.perfiles where preparador_id = org)); end if;
  end if;
  mios := array(select privado.mis_atletas());
  -- De cada persona, como mucho `tope` filas por el índice (espacio, seq); después, las `tope` primeras de todas.
  with k as (
    select q.espacio, q.id, q.seq from (select distinct e from unnest(mios || org) e) s cross join lateral (
      select r.espacio, r.id, r.seq from public.registros r where r.espacio = s.e and r.seq > desde
        and case when r.atleta_id is null then r.espacio = org and (r.clase <> 'plantilla' or org = y.id)
          when not r.atleta_id = any (mios) then false when r.atleta_id <> y.id then true when r.clase in ('nota', 'aplazada') then false
          when r.clase = 'plan' then r.datos ->> 'estado' in ('activo', 'anterior') else true end
      order by r.seq limit tope) q order by q.seq limit tope)
  select coalesce(jsonb_agg(privado.fila(r) order by k.seq), '[]'), max(k.seq), count(*) into res, fin, n from k join public.registros r on r.espacio = k.espacio and r.id = k.id;
  return jsonb_build_object('cambios', res, 'seq', coalesce(fin, desde), 'mas', n = tope, 'rechazadas', mal,
    'atletas', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nombre', f.nombre, 'consiente', privado.consiente(f.id), 'permiso', privado.permiso(f.id))), '[]') from public.perfiles f where f.preparador_id = y.id or (f.id = y.id and f.rol = 'atleta')));
end $$;

-- Puerta temporal para cargar la biblioteca desde fuera de la base sin pasar claves. Se abre, se carga y se cierra: dura una hora como mucho.
-- Sustituye :huella por el sha256 en hexadecimal de una llave larga al azar que solo tiene quien carga.
create table if not exists privado.cargas (huella text primary key, propietario uuid not null references public.perfiles (id) on delete cascade, caduca timestamptz not null);
alter table privado.cargas enable row level security; revoke all on privado.cargas from public, anon, authenticated;
create or replace function public.biblioteca_cargar(llave text, filas jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q uuid;
begin
  select propietario into q from privado.cargas where huella = encode(extensions.digest(llave, 'sha256'), 'hex') and caduca > now();
  if q is null or char_length(llave) < 40 then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return privado.cargar_biblioteca(q, filas);
end $$;
revoke execute on function public.biblioteca_cargar(text, jsonb) from public, authenticated; grant execute on function public.biblioteca_cargar(text, jsonb) to anon;
insert into privado.cargas select :'huella', id, now() + interval '1 hour' from public.perfiles where rol = 'preparador' and id = :'duenyo';

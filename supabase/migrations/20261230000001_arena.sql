-- SAYAGO Arena individual. Dos clases nuevas, privadas de cada atleta y su preparador:
--   reconocimiento: lo concede el preparador (medalla firmada o habilidad validada). El atleta solo lo lee.
--   vitrina: lo escribe el atleta (qué título, marco o decoración lleva y qué lecciones ha completado).
-- No borra ni cambia nada de lo que ya hay. Niveles, medallas, jefes y temporadas no se guardan: salen de los registros de siempre.
--
-- Solo añade. No reescribe privado.aplicar ni la lista de clases: las lee como estén y suma lo suyo, para convivir con otras
-- migraciones que también las cambian. Tiene que ir DESPUÉS de ellas. Se puede repetir sin daño.
do $arena$
declare def text; nueva text; quien constant text := '''cumplida'', ''inicial'''; borra constant text := '''despensa'', ''excepcion''';
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = 'public.registros'::regclass and conname = 'registros_clase_check';
  if def is null or position('''excepcion''::text' in def) = 0 then raise exception 'La lista de clases no es la esperada: revisar antes de aplicar Arena'; end if;
  if position('''vitrina''' in def) = 0 then
    execute 'alter table public.registros drop constraint registros_clase_check';
    execute 'alter table public.registros add constraint registros_clase_check ' || replace(def, '''excepcion''::text', '''excepcion''::text, ''reconocimiento''::text, ''vitrina''::text');
  end if;

  def := pg_get_functiondef('privado.aplicar(jsonb, public.perfiles)'::regprocedure);
  if position('''vitrina''' in def) = 0 then
    -- cada trozo tiene que estar una sola vez; si no, otra versión lo ha cambiado y hay que mirarlo a mano
    if (length(def) - length(replace(def, quien, ''))) <> length(quien) or (length(def) - length(replace(def, borra, ''))) <> length(borra) then raise exception 'privado.aplicar no es la esperada: revisar antes de aplicar Arena'; end if;
    nueva := replace(replace(def, quien, quien || ', ''vitrina'''), borra, borra || ', ''reconocimiento''');
    execute nueva;
  end if;
end $arena$;
revoke execute on function privado.aplicar(jsonb, public.perfiles) from public, anon, authenticated;

/* La forma se comprueba aquí porque la voz se reproduce y la firma se dibuja en el móvil de otra persona. La voz va dentro: unos 20 segundos. */
create or replace function privado.vale_arena() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.borrado then return new; end if;
  if new.clase = 'vitrina' then
    if coalesce(new.datos ->> 'tipo', '') not in ('estilo', 'leccion') or length(new.datos::text) > 4000 then raise exception 'Datos no válidos'; end if;
    return new;
  end if;
  if coalesce(new.datos ->> 'tipo', '') not in ('medalla', 'maestria') or length(new.datos::text) > 450000 or coalesce(new.datos ->> 'fecha', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'Datos no válidos'; end if;
  if new.datos ? 'audio' and coalesce(new.datos ->> 'audio', '') !~ '^data:audio/(mp4|webm|ogg|mpeg)[;a-zA-Z0-9=.,_-]*;base64,' then raise exception 'Nota de voz no válida'; end if;
  if new.datos ? 'firma' and coalesce(new.datos ->> 'firma', '') !~ '^[MLQ0-9 .-]+$' then raise exception 'Firma no válida'; end if;
  return new;
end $$;
revoke execute on function privado.vale_arena() from public, anon, authenticated;
drop trigger if exists vale_arena on public.registros;
create trigger vale_arena before insert or update on public.registros for each row when (new.clase in ('reconocimiento', 'vitrina')) execute function privado.vale_arena();

/* Aviso al propio atleta cuando su preparador le reconoce algo. Nunca se avisa de lo que hace otra persona. */
create or replace function privado.avisa_arena() returns trigger language plpgsql security definer set search_path = '' as $$
declare prep uuid;
begin
  if new.borrado or new.at < (extract(epoch from now()) - 86400) * 1000 then return new; end if;
  select preparador_id into prep from public.perfiles where id = new.atleta_id;
  perform privado.avisa(new.atleta_id, 'reconocimiento', 'SAYAGO Arena', privado.nombre_corto(prep) || case new.datos ->> 'tipo' when 'medalla' then ' te ha dedicado una medalla.' else ' ha validado una de tus habilidades.' end, case new.datos ->> 'tipo' when 'medalla' then '/arena/signature' else '/arena/mastery' end);
  return new;
exception when others then return new;
end $$;
revoke execute on function privado.avisa_arena() from public, anon, authenticated;
drop trigger if exists avisa_arena on public.registros;
-- Si el disparador común ya avisa de los reconocimientos, este sobra: llegaría dos veces
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'aviso_registro' and tgrelid = 'public.registros'::regclass and pg_get_triggerdef(oid) like '%reconocimiento%') then
    create trigger avisa_arena after insert on public.registros for each row when (new.clase = 'reconocimiento') execute function privado.avisa_arena();
  end if;
end $$;

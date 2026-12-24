-- Lo que el atleta apunta que ha comido (`extras`) se une elemento a elemento: gana la última edición de cada uno.
create or replace function privado.unir_dia(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := privado.unir(a, b, '{peso,pasos}'); k text; v jsonb;
begin
  for k, v in select * from jsonb_each(b -> 'comidas') loop
    if coalesce((b #>> array['m', 'c:' || k])::numeric, 0) > coalesce((a #>> array['m', 'c:' || k])::numeric, 0) then
      r := jsonb_set(r, array['comidas'], coalesce(r -> 'comidas', '{}') || jsonb_build_object(k, v));
      r := jsonb_set(r, array['m'], coalesce(r -> 'm', '{}') || jsonb_build_object('c:' || k, b #> array['m', 'c:' || k]));
    end if;
  end loop;
  if jsonb_typeof(b -> 'extras') = 'object' then
    for k, v in select * from jsonb_each(b -> 'extras') loop
      if not coalesce(r -> 'extras', '{}') ? k or coalesce((v ->> 'at')::numeric, 0) > coalesce((r #>> array['extras', k, 'at'])::numeric, 0) then
        r := jsonb_set(r, array['extras'], coalesce(r -> 'extras', '{}') || jsonb_build_object(k, v));
      end if;
    end loop;
  end if;
  return r;
end $$;

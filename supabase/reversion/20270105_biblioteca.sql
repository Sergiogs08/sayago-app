-- Quita la biblioteca privada. Las rutinas que ya se dieron a los clientes no dependen de ella y se quedan.
drop function if exists public.biblioteca_indice(); drop function if exists public.biblioteca_ver(text); drop function if exists privado.cargar_biblioteca(uuid, jsonb);
drop table if exists privado.biblioteca;

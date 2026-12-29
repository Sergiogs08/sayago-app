# Avatar 3D, versión 22 · relevo para la integración

Rama `claude/avatar-3d-v22`, sale de `66f39fc` (la producción del 29 de diciembre). Sin fusionar ni desplegar.

## Qué cambia

- **Cabeza**: párpados con relieve, lagrimal, ojeras y arrugas, cejas igualadas, patilla y nuca difuminadas, pelo más fino. El móvil lee ahora el mismo relieve y el mismo claro y oscuro que la escultura; antes usaba otra base y otro tono, y la cara cambiaba.
- **Gesto nuevo**: sonríe con la boca cerrada al guardar una serie (`cara(t, duro, contento)`). Parpadeo y esfuerzo siguen igual.
- **Manos**: nudillos, tendones, venas, pliegues y uñas (`manos.py`).
- **Gemelo**: baja hacia el tendón sin escalón (`gemelo.py`).
- **Estatua**: pecho arriba, mirada al frente y brazos con el dorsal abierto.
- **Barras y cables**: en curl, peso muerto, remos y press declinado la barra atravesaba el cuerpo; ahora lo roza. En lateral, serrato, encogimiento y press en polea el cable cruzaba el cuerpo; se ha movido la polea o el agarre. `choques.mts` no lo veía porque mide mal las piezas finas: para eso está `atraviesa.mts`.

## Ficheros

- Datos: `public/maniqui/*22*` (antes 21), `public/maniqui/foto24` (antes 23), `public/figura/11` (antes 10). Se cambia el número porque los móviles guardan los anteriores.
- Motor: `src/maniqui/{motor,vida,Vivo,indice,ejercicios,variantes,mas-maquinas}`, nuevo `src/maniqui/roce.ts`, `src/escena/partes.ts`, `src/ui/mochila.ts`, `vite.config.ts`.
- Herramientas: `tools/maniqui/{atraviesa,roce}.mts`, `tools/render/entrenador/{exporta,manos,gemelo,piel-estatua}.py`, `postura.mts`.
- Pruebas: `tests/maniqui.test.ts`, `tests/vida.test.ts`.

El formato de `atleta22.bin` cambia: cada punto de la cara lleva 15 bytes de gesto (antes 9). `motor.ts` y los datos 22 van juntos; uno sin el otro no funciona.

Dependencias nuevas: ninguna. Base de datos: sin cambios.

## Al integrar

`claude/optimistic-newton-pr3yp3` toca las mismas líneas de `ejercicios.ts` en **lateral-polea**, **serrato-polea** y **crunch-polea** (su `toca()`, el cable tangente a la roldana). Las dos cosas valen: quedarse con las coordenadas de esta rama y envolver la polea con `toca()`. Después, `atraviesa.mts` debe dar lo mismo que abajo.

`vite.config.ts` también cambia en `claude/vibrant-dijkstra-0k9xcx` y en la anterior: aquí solo cambian los números 21→22, 23→24 y 10→11.

Si otra rama añade ejercicios, su foto va en `foto24` y hay que hacerla con este personaje: `node tools/maniqui/fotos.cjs public/maniqui/foto24`.

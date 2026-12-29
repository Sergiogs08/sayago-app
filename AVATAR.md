# Avatar 3D, versión 22 · relevo para la integración

Rama `claude/avatar-3d-v22`, sale de `66f39fc`. La sesión integradora recogió hasta `9a209d6`, que es todo el código y los datos; después de ese commit solo cambia este documento.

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

## Pruebas (29/12/2026, en esta rama)

| Qué | Resultado |
| --- | --- |
| `tsc`, `npm run build`, compilación de pruebas | Bien |
| `npx vitest run` | 324 de 324 |
| Botones a 390 y 1440 | 902 y 897 mandos, sin fallos |
| Series, movimiento, gimnasio, móviles, cámara, medidas, pausas, caída, contraste, copiloto, nutrición, comida libre, escáner, ayudas, publicada, turno, versión, avisos, fallos | Bien |
| `atraviesa.mts`, los 238 | Lo mayor, el cable de `remo-polea-una`: 3 cm junto a la espinilla |
| `choques.mts`, los 238 | Apoyos en cojines de unos 4 cm; `ghr` 7 cm en el muslo y `aduccion` 5 cm |
| Mapa muscular en Hoy, Entreno y Cuerpo, y girar la estatua | Bien, sin errores |
| `asesoria` | El recorrido termina, pero casi siempre acaba en rojo por avisos de consola: ver abajo |
| `progreso` a 360, 390 y 1440 | Falla: ver abajo |

Los dos fallos salen igual en `66f39fc`, así que no vienen de esta rama:

- **`asesoria`**: el móvil de la prueba se queda sin conexión antes de haber bajado los ficheros del personaje, y el navegador apunta un `ERR_FAILED` por cada uno. La serie se guarda y se envía bien. Un filtro o esperar la descarga lo arregla en la prueba.
- **`progreso`**: al terminar el entreno espera dos premios (Club 100 y Nivel 8) y sale uno. Probablemente depende de la fecha del día; sin confirmar.

## Parecido

Con un comparador de caras (umbral de «misma persona», 0,363): 0,48 de frente, 0,36 y 0,39 en tres cuartos. El perfil se comprobó a ojo. La sonrisa es genérica: no hay foto de referencia sonriendo. Sin probar en un teléfono físico.

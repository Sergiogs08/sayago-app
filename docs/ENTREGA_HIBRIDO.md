# Preparación híbrida y oposiciones: entrega

30 de diciembre de 2026. Rama `claude/inspiring-darwin-8nmq92`. **Publicado el 30/12/2026 a las 23:33 UTC con permiso de Sergio** (`docs/PUBLICAR.md`). Todo se probó con personas inventadas y ningún dato de clientes cambió.

![Atleta](hibrido/atleta.webp)
![Preparador](hibrido/preparador.webp)

## Qué puedes hacer ahora

**Tú**

| Qué | Dónde |
|---|---|
| Traer una planificación entera desde un archivo | Ficha del cliente, *Entreno*, *Empezar otra rutina*, *Traer una planificación completa* |
| Programar carrera, natación y otras 27 modalidades, escribiéndolas como se dicen | *Modificar la rutina*, *Otras sesiones* |
| Dejar versiones autorizadas de una sesión | En cada día o sesión, *Añadir versión* |
| Mover, copiar, quitar o añadir algo un día sin tocar el plan | *Preparación*, *Calendario* |
| Convocatorias, mínimos y baremos; SEPA y Oviedo ya preparadas | *Preparación*, *Convocatorias y ritmos* |
| Ritmos que salen de sus tiempos (P0, R, P, T100 o los tuyos) | La misma pantalla, *Referencias* |
| Temporada, simulacros y separación entre ensayos; autorizaciones | La misma pantalla |
| Ver la semana entera, prevista y hecha, sin abrir sesiones | *Resumen* y cada revisión |
| Comparar semanas, bloques, ritmos y series | *Preparación*, *Rendimiento* |
| Ver el plan como lo verá él antes de aprobarlo | En el borrador, *Así lo verá* |
| Menús por modalidad, doble sesión o día de prueba | En la dieta, *Cuándo* |
| Decidir qué ve y qué anota cada uno | *Ficha*, *Qué necesita* |

**Él**

Abre Hoy y ve la sesión que toca ahora y las que quedan. Empieza con el cronómetro o la apunta después. Tiene sus pruebas con los días que faltan, su carga, su rendimiento y sus retos en Arena, siempre contra sí mismo.

**Quien solo hace gimnasio** no ve nada nuevo. Lo comprueba una prueba.

## Cómo importar tu planificación

1. Publica primero la migración y la web (abajo), o pruébalo en la demostración.
2. Abre la ficha del cliente, *Entreno*, *Empezar otra rutina*, *Traer una planificación completa* y elige tu JSON. Se lee en tu dispositivo: **no lo subas al repositorio, que es público.**
3. En *Dudas*, resuelve lo que marque. Lo que no entiende lo pregunta y conserva el texto.
4. En *Contenido*, pasa las semanas y compara con tu documento.
5. En *Guardar*, elige qué traer. El plan y el menú quedan en borrador.
6. Contrasta los mínimos con las bases vigentes y márcalo en la convocatoria.
7. Revisa el borrador, pulsa *Así lo verá* y apruébalo.

Las referencias iniciales del archivo entran como punto de partida, nunca como marca. Los umbrales del SEPA sin puntos se guardan escritos: los puntos los pones tú en el baremo. Traer el archivo dos veces no duplica nada.

## Arquitectura y base de datos

- `src/dominio/deporte/`: cálculo puro, sin pantallas. Tiempos, tramos, fórmulas con gramática propia, marcas, carga, agenda, avisos, importador.
- `Rutina.otras` guarda las sesiones que no son de gimnasio, con los mismos borradores, versiones y aprobación.
- Siete clases nuevas de registro: actividad, marca, convocatoria, referencia, temporada, ajuste y autorización.
- `20261231000002_deporte.sql` solo añade: las siete clases, sus permisos, cómo se unen dos móviles y dos avisos. Se puede repetir. La vuelta atrás está probada y no borra datos.
- Decisiones: `DECISIONES.md`. Requisito por requisito: `docs/HIBRIDO_SEGUIMIENTO.md`.

## Pruebas

Todas en local, con datos ficticios, el 30/12/2026.

| Qué | Resultado |
|---|---|
| Tipos y compilación | Sin errores |
| Unidad, dominio y servidor | 724 de 724 |
| De ellas, contra Supabase local con cuentas distintas | 73, cinco nuevas de esta parte |
| Recorridos de navegador a 390 y a 1440 | 46 de 46 en cada tamaño |
| Recorrido híbrido a 360, 390 y 1440 | Bien |
| Recorrido híbrido con servidor: importar, aprobar, cerrar la app sin red, dos móviles, aislamiento | Bien (`hibrido-servidor.mjs`) |
| Recorridos con servidor de antes: `fallos`, `estudio`, `juntos`, `asesoria`, `avisos` | Bien los cinco |
| Pantallas en ocho anchos, de 320 a 1920 | 73, bien |
| Contraste, claro y oscuro, a 390 y 1440 | 16 grupos de 16 |
| Botones de las pantallas nuevas y las del opositor | 650 a 390 y 656 a 1440, sin fallos |
| Lecciones de Academy hechas enteras | 287 a 390 y 289 a 1440 |
| Migración | Se puede repetir, se revierte y se vuelve a poner. La función queda igual (misma huella) |
| Arranque | 604 KB frente a 572 antes. Primera pantalla y cambio de pestaña, iguales |
| Actualización de la app ya instalada (`version.mjs`) | **Inestable: falla 3 de cada 8 veces**, igual en la versión de antes de esta parte. Sin resolver |

Los 46 recorridos y Academy a 390 se pasaron antes de los últimos retoques (material e indicación del día en Hoy, logotipo, ancho de dos enlaces). Después se repitieron `vistas`, `hibrido`, `auditoria`, `radar`, `arena`, los anchos, los botones y Academy a 1440.

### Las 18 obligatorias

| | Resultado | Dónde |
|---|---|---|
| 1. Bloque de 31 ejercicios, 186 pautas, 18 sesiones, 15 pruebas y 35 tomas | Bien | `tests/importa.test.ts`, `hibrido.mjs` |
| 2. Rodaje y pádel, 450 unidades, uno no acaba el otro | Bien | `hibrido.mjs` |
| 3 a 7. Mediana, 3.000, T100, cuerda y salto al límite, marcas que no cuentan | Bien | `tests/deporte.test.ts`, `hibrido.mjs` |
| 8. Viernes corto sin incumplimientos | Bien | `tests/deporte.test.ts`, `hibrido.mjs` |
| 9. Ensayo de paleado que sustituye | Bien | `tests/deporte.test.ts`, `tests/importa.test.ts` |
| 10. Cerrar a medias, sin conexión, volver y sincronizar | Bien | `hibrido-servidor.mjs`, `hibrido.mjs`, `caida.mjs` |
| 11. Dos dispositivos | Bien | `hibrido-servidor.mjs`, `tests/servidor.test.ts` |
| 12. Importar dos veces | Bien | `hibrido.mjs`, `hibrido-servidor.mjs` |
| 13. Semana incompleta | Bien | `tests/deporte.test.ts`; la semana en curso va aparte |
| 14. Fin de semana flexible | Bien | `tests/importa.test.ts` |
| 15. Clientes de siempre, igual | Bien | `hibrido.mjs` y todos los recorridos anteriores |
| 16. Nadie ve lo de otro | Bien | `tests/servidor.test.ts`, `hibrido-servidor.mjs` |
| 17. Semanas, año, horas y fin de bloque | Bien | `tests/deporte.test.ts` |
| 18. 360, 390 y 1440 | Bien | `hibrido.mjs`, `anchos.mjs`, `contraste.mjs` |

## Auditoría: qué encontré y arreglé

- Los campos numéricos del registro se guardaban con cada tecla y perdían el foco al escribir.
- El calentamiento entraba en los tiempos y habría estropeado las medianas.
- En el bloque siguiente, las referencias mezclaban datos de los dos bloques.
- Las semanas anteriores al primer plan contaban como falladas.
- Arena mandaba descansar un día de piscina, y la adherencia solo contaba el gimnasio.
- Un entreno de gimnasio movido a otro día seguía saliendo en Hoy.
- En escritorio, el logotipo no llevaba a inicio: lo tapaba la barra lateral. Venía del rediseño.
- Textos ilegibles en claro y botones pequeños en las pantallas nuevas.

## Límites

- **Pendiente: la entrada sola de una versión nueva.** Si alguien no pulsa «Actualizar» y vuelve a abrir la app, a veces la página se queda sin responder en la prueba automática. No se sabe aún si es la app o el navegador de pruebas. No viene de esta parte: la versión anterior falla lo mismo.
- **No lo he probado en un iPhone ni en un Android de verdad**, solo en navegador. Lo primero que hay que mirar es el cronómetro con la pantalla apagada: el tiempo sigue, pero no puede sonar.
- **No he visto tu archivo real.** La muestra es inventada y sigue tu contrato: cuenta con alguna duda más que resolver.
- **Los mínimos de SEPA y Oviedo son los que me diste**, sin contrastar. La app lo dice hasta que los marques.
- Los archivos FIT, GPX y TCX se leen, pero solo se han probado con archivos construidos a mano. Garmin, Strava, Polar, COROS, Apple Health y Health Connect **no están conectados**: qué pide cada uno, en `docs/INTEGRACIONES.md`.
- Los ejercicios específicos (trepa, paleado, torre…) no tienen demostración en 3D. Se explican con texto y con el vídeo que pongas.
- El consentimiento habla de «tus entrenos». Cubre carrera, natación y marcas, pero conviene que quien lleve tu protección de datos confirme si quiere nombrarlas.

## Publicar y volver atrás

Con tu permiso, y en este orden:

1. Copia de seguridad de la base.
2. Aplicar `20261231000002_deporte.sql`. La web actual sigue funcionando igual con ella puesta.
3. Publicar la rama (incluye también el rediseño, que tampoco está publicado).
4. Entrar, abrir un cliente de gimnasio y comprobar que todo sigue igual. Después, importar.

Si algo va mal: *Instant Rollback* en Vercel. No hace falta quitar la migración. Detalle: `docs/VOLVER_ATRAS.md`.

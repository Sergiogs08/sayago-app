# Auditoría e integración del trabajo de Codex y ChatGPT

Abierta el 29/12/2026. Se han leído los 18 commits de `codex/sayago-coach-20261227` y `codex/sayago-revisiones-20261229`, y las cuatro ramas `chatgpt/*`, que el 26/12 se habían dado por descartadas y aquí se vuelven a evaluar.

**Punto de partida.** Las dos ramas de Codex están fusionadas enteras en `claude/optimistic-newton-pr3yp3` (commit `3c9c17b`, fusión sin aplastar: se conserva cada commit y su autor). No había divergencia: Codex partió del último commit de Claude. Las `chatgpt/*` no se fusionan (parten de una versión muy anterior y pisarían código que ya las superó); se recuperan por funciones.

Decisiones: **A** integrar · **B** integrar y mejorar · **C** reconstruir · **D** fusionar con lo que había · **E** descartar con motivo.

## 1. Matriz

La columna «Estado final» se actualiza al cerrar cada fila; mientras no lo esté, dice qué falta.

<!-- matriz -->
| Funcionalidad | Archivo o commit de origen | Estado anterior | Estado actual | Decisión | Justificación | Mejoras aplicadas | Pruebas realizadas | Estado final |
|---|---|---|---|---|---|---|---|---|
| Radar, Jornada y mesa de revisión | `equipo/Equipo.tsx`, `Jornada.tsx`, `dominio/jornada.ts` | Lista «Pendiente de mí» (Claude) | Cola única por persona con su análisis al lado; en el móvil, «y N más» despliega el resto | **D** | El cálculo de urgencias de Claude es más completo; las citas y la mesa de Codex hacían falta | Citas de reevaluación, cobros y vídeos entran en la misma cola; la insignia cuenta personas | `tests/pendientes.test.ts`, `radar.test.ts`; `turno.mjs`, `asesoria.mjs` | Integrado |
| Coach Autopilot | `atleta/Revision.tsx`, `equipo/Balance.tsx` | Copiloto con respuesta y ajuste de dieta (Claude) | Revisión en dos columnas: datos y lectura a un lado, decidir y responder al otro | **B** | Buena base, sin análisis previo | Propuestas con sus motivos, tendencias, paso a la siguiente y revisión en vídeo. Nada se aplica sin aprobar | `tests/copiloto.test.ts`, `inteligencia-coach.test.ts`; `copiloto.mjs`, `asesoria.mjs` | Integrado y mejorado |
| Consultas del equipo | `equipo/Laboratorio.tsx` (`Consultas`) | No existía | Preguntas escritas en lenguaje normal, resueltas en el dispositivo | **B** | Útil y fiable; el resto era una idea documentada | Temas, personas nombradas y plazos; dice cuándo no entiende | `tests/consultas.test.ts` | Integrado y mejorado |
| Decisiones privadas y reevaluación | `equipo/Decisiones.tsx`, `dominio/decisiones.ts` | Solo motivo del plan | Pantalla de intervenciones y formulario en la revisión | **B** | Lo mejor de Codex para el oficio | Se rellena desde una propuesta; la reevaluación vuelve sola a la cola | `decisiones.test.ts`, `Decisiones.test.tsx`; RLS aislado | Integrado y mejorado |
| Perfil deportivo longitudinal | `atleta/PerfilDeportivo.tsx`, `dominio/inteligencia.ts` | No existía | Apartado Perfil en la ficha | **C** | Idea excelente, imposible de leer de un vistazo | Filas con gráfico, cobertura y confianza en vez de párrafos | `tests/inteligencia-coach.test.ts`; `botones.mjs` | Reconstruido |
| ADN de respuesta | `progreso/Respuesta.tsx`, `respuesta.ts` | Comparación por ejercicio (Claude) | Se ve desde el análisis de cada persona y desde Progreso | **B** | Compara diez variables con pares comparables | Sale de su escondite; comparte cálculo con el perfil | `tests/inteligencia-coach.test.ts`; `progreso.mjs` | Integrado y mejorado |
| Laboratorio A/B | `equipo/Laboratorio.tsx`, `simular` | No existía | Tres escenarios sobre el plan real, con hipótesis y seguimiento | **C** | El encargo pide tres escenarios, diez variables y ciclo hipótesis–decisión | Diferencias entre escenarios y prueba guardada en privado. No cambia ningún plan | `tests/inteligencia-coach.test.ts`; `botones.mjs` | Reconstruido |
| Contraste sueño–rendimiento | `dominio/patron.ts`, `equipo/Tendencia.tsx` | No existía | Una fila del perfil | **A** | Exige muestras mínimas y no afirma causa | Nombra lo que puede confundir | `tests/patron.test.ts` | Integrado |
| Balance semanal | `equipo/Balance.tsx`, `dominio/balance.ts` | Tabla de seguimiento (Claude) | Dentro de la revisión, junto a sus datos | **D** | Mismos datos con dos presentaciones | Una sola presentación | `tests/balance.test.ts` | Integrado |
| Tendencias 4–24 semanas | `equipo/Tendencia.tsx` | No existía | Curvas compartidas en la revisión | **C** | El dato es bueno; el gráfico, no | Huecos visibles donde no hay dato; colores de la marca | `contraste.mjs`; capturas | Reconstruido |
| Informe imprimible | `equipo/Informe.tsx` | No existía | Se abre desde la revisión | **A** | Resuelve una entrega real sin datos privados | — | Lectura del código: no incluye notas privadas | Integrado |
| Revisión del atleta con borrador | `atleta/Revision.tsx`, `datos/almacen.ts` | Se perdía al salir | Implementado | **A** | Correcto tal cual | — | `tests/cola.py` | Integrado |
| Live Coach | `atleta/lecturaSerie.ts`, `Entreno.tsx` | `propuesta` (Claude) | Una frase tras la serie; Claude decide el peso | **D** | Claude decide el peso y Codex lee la serie | Una serie sin apuntar vuelve a no frenar la subida | `tests/historial.test.ts`; `series.mjs` | Integrado |
| RIR sin rellenar | `atleta/Entreno.tsx` | Venía rellenado | Tocar el margen guarda la serie | **B** | El dato honesto es mejor, pero hay que recuperar la rapidez | Los mismos toques que antes y dato honesto | `series.mjs`, `asesoria.mjs` | Integrado y mejorado |
| Configuración de máquinas | `atleta/Maquina.tsx` | Nota libre | Implementado, solo en el dispositivo | **A** | Útil y privado | — | Lectura del código | Integrado |
| Técnica: serie frente a serie | `inteligencia.ts` (`tecnica`) | Medición por repetición (Claude) | Implementado | **A** | Aprovecha lo que ya se medía | — | `tests/coach-arena.test.ts` | Integrado |
| Bandeja de vídeos | `equipo/Planificar.tsx` | Vídeos en el chat | En la cola y en Planificar, junto a las series del Estudio | **B** | En otro dispositivo todo volvía a «por revisar» | El estado viaja entre dispositivos como nota privada | `asesoria.mjs`, `estudio.mjs` | Integrado y mejorado |
| Agenda y bloque completo | `equipo/Planificacion.tsx`, `planificacion.ts` | Aviso de caducidad (Claude) | Calendario en el Radar | **B** | Falta verlo como calendario | Vista de calendario | `tests/planificacion.test.ts`; `botones.mjs` | Integrado y mejorado |
| Tabla del bloque, lote, deshacer | `equipo/Tabla.tsx`, `Lote.tsx`, `Editor.tsx` | Editor por semanas (Claude) | Implementado | **A** | Ahorra trabajo repetido | — | `tests/controlPlan.test.ts` | Integrado |
| Energía por día | `equipo/Energia.tsx` | Ajuste global (Claude) | Implementado | **A** | Complementa al copiloto | — | `tests/copiloto.test.ts` | Integrado |
| Qué comer con lo que tengo | `atleta/DespensaPlan.tsx`, `despensaPlan.ts` | Cambios equivalentes (Claude) | Implementado | **A** | Caso real no cubierto | — | Pruebas de Codex | Integrado |
| Gestión económica | `equipo/Negocio.tsx`, `cuotas.ts`, `movimientos.ts` | No existía | Cobros, acuerdos que se repiten, renovaciones y previsión | **B** | Base contable correcta | Recurrencia, meses, ventanas de edición. Lo previsto no se mezcla con lo cobrado | `tests/cuotas.test.ts`, `negocio.test.ts`; `botones.mjs` | Integrado y mejorado |
| Arena y temporada | `progreso/arena.ts`, `Temporada.tsx` | Rangos y trofeos (Claude) | Trece salas de la sesión de Arena; la temporada de Codex, dentro | **A** | Temporada útil; el reto, incompatible con una Arena individual | **El Reto privado entre personas se retira por decisión de Sergio**: Arena es solo individual | `tests/arena.test.ts`; `arena.mjs` a 390 y 1440 | Integrado; reto descartado |
| Pasaporte y anuario | `progreso/Pasaporte.tsx`, `Logros.tsx` | Láminas (Claude) | Pasaporte en ventana y anuario de doce meses en Legacy | **B** | Buena pieza fuera de la marca | Letra y colores de la marca; meses que se pueden tocar en el móvil | `arena.mjs`, `contraste.mjs` | Integrado y mejorado |
| Puntos sin repetir día | `progreso/calculo.ts` (`puntosDias`) | Puntuaba repetir | Implementado | **A** | No premia entrenar de más | — | `tests/progreso.test.ts` | Integrado |
| Inicio según el momento del día | `atleta/Hoy.tsx`, `dominio/jornada.ts` (`tramo`) | Inicio fijo | Implementado | **A** | Lo que toca, primero | — | `dominio/jornada.test.ts` | Integrado |
| Decorado de sala | `atleta/SalaHoy.tsx`, `salaHoy.css` | Figura sobre gimnasio oscuro (Claude) | La sala se queda, atenuada, detrás de la figura | **C** | Compite con la figura y usa dorados ajenos | Fuera el anillo dorado y la palabra contorneada | `movimiento.mjs`; capturas | Reconstruido |
| Guías por sección | `ui/Guia.tsx` | Ayudas (Claude) | No se abren solas: están en «?» | **A** | Complementarias | Ya no tapan el menú al entrar. Academy parte de sus textos | `ayudas.mjs`, `botones.mjs` | Integrado y mejorado |
| Sesión recuperable | `ui/App.tsx`, `datos/servidor.ts` | Un corte sacaba de la cuenta | Abre al momento con lo guardado, también sin cobertura | **B** | Fiabilidad | Corregida una regresión: con el acceso caducado y sin red no abría | `fallos.mjs` | Integrado y mejorado |
| Aislamiento entre clientes | `tests/rls-aislado.mjs` | Pruebas con Supabase local | Con PGlite y, además, contra Supabase local | **A** | Se puede ejecutar sin servidor | Cubre Arena y Estudio | 32 comprobaciones aisladas; `tests/servidor.test.ts`, 66 de 66 | Integrado |
| Rangos, vitrina, fantasma, resumen, criterio | `chatgpt/progreso-sayago`, `chatgpt/sayago-integrado` | Descartada el 26/12 como código | Las diez ideas viven en `src/progreso/` | **C** (hecho antes) | La versión actual cubre todos los ejercicios y sincroniza | Reescritas el 26/12 | `tests/progreso.test.ts` | Integrado |
| Limpiar filtros y ficha a dos columnas | `chatgpt/entrenador-3d` · `Biblioteca.tsx`, `biblioteca.css` | Descartada sin motivo escrito | En Biblioteca | **B** | Mejora real de la biblioteca | — | `botones.mjs` | Recuperado |
| Titular sin WebGL | `chatgpt/entrenador-3d` · `sin-webgl.css` | Descartada sin motivo escrito | La cabecera tiene titular aunque no haya 3D | **B** | Sin 3D la cabecera quedaba vacía | — | `botones.mjs`, que corre sin 3D | Recuperado |
| Cable tangente a la polea | `chatgpt/entrenador-3d` · `ejercicios.ts` (`reenvio`) | Descartada con la rama | El cable sale tangente a la polea en los ejercicios de cable | **C** | El cable salía del eje de la polea | Reescrito sobre el avatar 22; por el otro lado cuando rozaría el cuello. Menos roces que antes | `tools/maniqui/atraviesa.mts`, `tests/maniqui.test.ts`; fotos rehechas | Recuperado y reconstruido |
| Discos que entran de uno en uno | `chatgpt/entrenador-3d` · `cambio.ts` | Descartada como código | Ya existe una versión propia (`material.ts`, `vida.ts`) | **E** | La actual hace lo mismo y además lleva al atleta al apoyo antes de cambiar | — | `tests/vida.test.ts` | Descartado: superado |
| Retrato por deformación | `chatgpt/rostro-sayago` · `retrato.ts` | Descartada el 26/12 | Revisada otra vez | **E** | Deforma en el móvil una malla que ya no se usa; las proporciones se corrigieron en origen | — | Lectura del código | Descartado: superado |
| Piloto de Blender | `chatgpt/entrenador-3d` · `tools/render/piloto` | Descartada el 26/12 | Revisada otra vez | **E** | Cuerpo de prueba que su propia ficha declara no apto; sin Blender aquí no se puede continuar | — | Lectura de su `README` | Descartado |
<!-- /matriz -->

## 2. Las diez preguntas, función por función

Orden: 1 problema que resuelve · 2 al preparador · 3 al asesorado · 4 qué había · 5 cuál es mejor y por qué · 6 qué se combina · 7 dónde vive · 8 diseño · 9 mejora · 10 cómo se comprueba.

**Radar y jornada.** 1 Saber qué hacer al abrir. 2 Es su pantalla principal. 3 Respuestas antes. 4 «Pendiente de mí» (Claude): lista por urgencia deducida de los datos. 5 La cola de urgencias de Claude calcula mejor (13 clases, pausas, caducidades); Codex añade lo que faltaba: citas de reevaluación, deuda, agenda y mesa. 6 Urgencias de Claude + reevaluaciones, cobros, agenda y mesa de Codex, en una sola lista. 7 `dominio/autopilot.ts` y `equipo/Centro.tsx`. 8 Tres zonas en escritorio (indicadores, cola, contexto); la estatua deja de ocupar media pantalla. 9 Panel con las pruebas de cada aviso, teclado y siguiente automático. 10 Pruebas de orden y de no duplicar; recorrido a 390 y 1440.

**Coach Autopilot (revisión preanalizada).** 1 Abrir una revisión y tener que buscar los datos. 2 Le ahorra la preparación. 3 Respuestas con más contexto. 4 Copiloto de Claude: respuesta redactada y ajuste de dieta. 5 Son complementarios. 6 Copiloto + Balance + Decisiones + borrador recuperable + siguiente de la cola. 7 `autopilot.ts` produce un informe con señales, evidencia y propuestas. 8 Vista dividida en escritorio. 9 Comparación semanal y tendencias de 4, 8 y 12 semanas en gráfico. 10 Datos sintéticos con respuesta conocida.

**Consultas del equipo.** 1 «¿Quién lleva tres semanas sin…?» exigía abrir ficha a ficha. 2 Alto. 3 Indirecto. 4 No existía. 5 La de Codex es la única: seis filtros fijos y fiables. 6 Se conservan como preguntas hechas y se añade lenguaje natural. 7 `dominio/consultas.ts`, local y determinista. 8 Una caja en el centro de operaciones, siempre a mano con `/`. 9 Cada fila lleva el dato, el periodo y el enlace a su origen; si no entiende, lo dice y ofrece lo que sí sabe. 10 Pruebas con las diez preguntas del encargo.

**Decisiones privadas y reevaluación.** 1 Se cambia algo y nadie vuelve a mirar qué pasó. 2 Muy alto: es su memoria profesional. 3 Cambios mejor justificados. 4 Motivo del plan. 5 Codex, con pruebas. 6 Con el historial de planes. 7 Sigue como nota privada (no exige migración y la base ya impide leerla al atleta). 8 Fechas legibles y tarjeta propia. 9 Al vencer entra en la cola con el antes y el después medidos. 10 Pruebas de formato, vencimiento y aislamiento.

**Perfil deportivo longitudinal.** 1 Los datos están, el patrón no. 2 Alto. 3 Entiende qué le funciona. 4 Progreso por ejercicio. 5 La idea de Codex es mejor; su forma (párrafos) no se lee. 6 ADN de respuesta + perfil + mapa de seis semanas. 7 `dominio/perfil.ts`. 8 Filas con gráfico, cobertura y límites. 9 Dice con cuántos datos habla y qué puede confundir. 10 Casos con pocos datos: debe callar.

**ADN de respuesta (bloque A frente a B).** 1 Saber qué cambió entre dos bloques. 2 Alto. 3 Bajo. 4 `comparar` de `progreso/calculo.ts` (por ejercicio). 5 Codex compara diez variables; Claude, un ejercicio con más detalle. 6 Las dos. 7 `progreso/respuesta.ts`. 8 Pasa a verse desde el análisis de la ficha, no enterrada en Fuerza. 9 Alimenta la biblioteca de intervenciones. 10 Pruebas existentes de Codex.

**Laboratorio y simulador.** 1 Pensar un cambio antes de proponerlo. 2 Medio-alto. 3 Ninguno directo. 4 Nada. 5 Codex. 6 Con ajuste de dieta y volumen previsto. 7 `dominio/laboratorio.ts`. 8 Tabla A/B/C con diferencias. 9 De tres campos a todos los pedidos, partiendo del plan real, con hipótesis → resultado → decisión. 10 La aritmética se prueba; no predice fisiología.

**Contraste sueño–rendimiento.** 1 Sospechas sin dato. 2 Medio. 3 Medio. 4 Nada. 5 Codex, prudente (pide muestras mínimas). 6 Entra en el perfil. 7 `dominio/patron.ts`. 8 Una fila más del perfil. 9 Nombra lo que puede confundir. 10 Sus pruebas.

**Tendencia y balance.** 1 Ver 4–24 semanas sin hoja de cálculo. 2 Alto. 3 Medio. 4 «Seguimiento» de Claude (tabla). 5 Tabla: Claude; gráfico y comparación: Codex. 6 Ambas. 7 Se comparte `ui/Curva.tsx`. 8 Barras doradas fuera de paleta: se rehacen. 9 Huecos visibles donde no hay dato. 10 Cuadre con `semana()`.

**Informe imprimible.** 1 Entregar algo al cliente. 2 Medio. 3 Alto. 4 Nada. 5 Codex. 6 Con el resumen de láminas. 7 `equipo/Informe.tsx`. 8 Tipografía de la app en papel. 9 No incluir notas privadas (verificado). 10 Vista de impresión.

**Revisión del atleta con borrador.** 1 Perder lo escrito. 2 Indirecto. 3 Muy alto. 4 Se perdía al salir. 5 Codex. 6 — 7 `datos/almacen.ts` (meta local). 8 — 9 Ninguna; correcto. 10 Recorrido con recarga.

**Live Coach.** 1 Qué hacer con la siguiente serie. 2 Medio. 3 Muy alto. 4 `propuesta` de Claude. 5 Claude decide el peso; Codex interpreta la serie recién hecha. 6 Las dos: una frase, no dos avisos. 7 `atleta/lecturaSerie.ts`. 8 Una línea junto a la serie. 9 Respeta descarga y técnica. 10 Casos por RIR y rango.

**RIR sin rellenar.** 1 El RIR prellenado se guardaba sin pensar. 2 Datos fiables. 3 Un toque más. 4 Prellenado. 5 Codex tiene razón en el dato; Claude, en la rapidez. 6 RIR en botones: tocar el RIR **guarda la serie**, y son los mismos toques que antes. 7 `atleta/Entreno.tsx`. 8 Fila de seis botones. 9 Se puede guardar sin RIR y queda como no medido. 10 Contar toques en el recorrido.

**Configuración de máquinas y gimnasios.** 1 Volver a buscar el ajuste del asiento. 2 Bajo. 3 Alto. 4 Nota libre. 5 Codex. 6 — 7 `atleta/Maquina.tsx`, en el dispositivo. 8 Correcto. 9 Dejar claro que no viaja entre móviles. 10 Recorrido.

**Técnica por cámara: serie frente a serie.** 1 Medir sin comparar no sirve. 2 Medio. 3 Alto. 4 Medición por repetición (Claude). 5 Complementarias. 6 Ambas. 7 `dominio/inteligencia.ts` → `tecnica`. 8 — 9 Un solo ángulo y una sola cámara: se dice. 10 Muestras grabadas.

**Bandeja de vídeos.** 1 Vídeos perdidos en el chat. 2 Muy alto. 3 Alto: sabe si ya está corregido. 4 Chat. 5 Codex. 6 Con el chat. 7 El estado estaba solo en `localStorage`: en otro ordenador, todo volvía a «por revisar». Pasa a nota privada sincronizada. 8 En la cola. 9 La última corrección se ve en el ejercicio. 10 Dos dispositivos.

**Agenda, bloque completo, mapa del bloque.** 1 Ver qué termina y cuándo. 2 Alto. 3 Bajo. 4 Aviso de caducidad. 5 Codex para la vista, Claude para la urgencia. 6 Las dos. 7 `equipo/planificacion.ts`. 8 Calendario en el centro. 9 — 10 Pruebas existentes.

**Tabla del bloque, lote, deshacer, versión anterior.** 1 Programar por semanas sin repetir trabajo. 2 Muy alto. 3 Indirecto. 4 Editor por semanas (Claude). 5 Complementarios. 6 Todo. 7 `equipo/Editor.tsx`, `Tabla.tsx`, `Lote.tsx`. 8 — 9 — 10 Pruebas existentes de `controlPlan` y `lote`.

**Energía por día.** 1 Cambiar kcal de un día viendo los macros. 2 Alto. 3 — 4 Ajuste global del copiloto. 5 Complementarios. 6 Ambos. 7 `equipo/Energia.tsx`. 8 — 9 — 10 Suma de macros.

**Qué comer con lo que tengo.** 1 Nevera a medias. 2 Bajo. 3 Alto. 4 Cambios equivalentes. 5 Complementarios. 6 Ambos. 7 `atleta/despensaPlan.ts`. 8 — 9 — 10 Pruebas.

**Negocio.** 1 Cobros en una hoja aparte. 2 Muy alto. 3 Ninguno (no lo ve). 4 Nada. 5 Codex: céntimos enteros, anulación en vez de borrado, CSV seguro. 6 Con la cola. 7 Notas privadas `cuota-v1-`. 8 Era un acordeón de móvil. 9 Recurrencia, renovaciones, previsión, altas y bajas. 10 Pruebas de dinero y aislamiento.

**Arena, temporada, pasaporte, anuario.** 1 Volver mañana. 2 Bajo. 3 Alto. 4 Rangos, trofeos y resúmenes (Claude). 5 Claude en cálculo; Codex en anuario. El reto entre personas se retiró el 29/12 (`docs/ARENA.md`). 6 Todo. 7 `progreso/arena.ts`, `Temporada.tsx`, `Pasaporte.tsx`. 8 Dorado fuera de paleta y otra letra: se rehacen. 9 — 10 Nada premia entrenar de más.

**Puntos sin repetir día.** 1 Entrenar dos veces lo mismo daba más puntos. 2 — 3 Protege. 4 Puntos por día. 5 Codex. 6–9 Integrado. 10 Sus pruebas.

**Inicio contextual y decorado.** 1 Que el inicio cambie con el día. 2 — 3 Alto. 4 Hoy (Claude). 5 Contexto: Codex; limpieza: Claude. 6 Contexto de Codex sobre fondo limpio. 7 `atleta/Hoy.tsx`. 8 El decorado (racks repetidos, anillo dorado, palabra contorneada tras la figura) contradice una decisión tomada el 27/12. 9 Se simplifica. 10 Capturas.

**Guías por sección.** 1 Que cueste empezar. 2 Medio. 3 Alto. 4 Ayudas (Claude). 5 Complementarias. 6 Ambas. 7 `ui/Guia.tsx`. 8 — 9 — 10 Recorrido de ayudas.

**Sesión recuperable.** 1 Salir de la cuenta por un corte. 2 y 3 Alto. 4 Se perdía. 5 Codex. 7 `datos/servidor.ts`. 10 `tests/sesion_aislada.py`.

**Ramas `chatgpt/*`.** Rangos, vitrina, puntos, fantasma, tendencia, mapa, comparación, resumen y criterio del preparador: las diez ideas estaban ya en la app, escritas de nuevo y con más cobertura (rangos en todos los ejercicios y no solo en banca, peso corporal de aquel día, sincronización del criterio). La lectura de hoy encuentra **cuatro cosas que se quedaron fuera sin motivo suficiente**: limpiar filtros y ficha a dos columnas en la biblioteca, titular legible cuando el móvil no tiene WebGL, y el cable tangente a la polea en vez de salir del eje.

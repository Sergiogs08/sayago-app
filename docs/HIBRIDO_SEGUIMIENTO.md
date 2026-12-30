# Preparación híbrida y oposiciones: seguimiento

Encargo íntegro: `docs/DIRECTIVA_HIBRIDO_OPOSICIONES.md`. Rama `claude/inspiring-darwin-8nmq92`. **Nada publicado ni aplicado en la base real.**

Estados: PENDIENTE · EN DESARROLLO · HECHO (existe y guarda) · PROBADO (con el nombre de la prueba).

## Auditoría de partida (30/12/2026)

| Qué había | Hasta dónde llegaba |
|---|---|
| Perfil «Oposición o preparación híbrida» | **Solo ordenaba registros y pilares.** Ni sesiones, ni pruebas, ni marcas |
| Rutina | Un entreno de gimnasio por día, por semanas, con versiones y aprobación. Sólido |
| Cardio | Un campo de kcal al día. No se podía programar ni registrar una carrera |
| RIR | Completo. RPE no existía |
| Dieta por días, días libres, equivalencias | Completo |
| Importar | Excel de rutina, dieta y seguimiento con formato propio. Ni JSON ni CSV |
| Avisos al preparador | Completos para gimnasio, dieta y peso |

## Decisiones de arquitectura

1. **El plan gana `otras`** (`Rutina.otras`): sesiones que no son de gimnasio, con las mismas versiones, borradores y aprobación. Los `dias` de gimnasio no cambian: quien solo hace pesas no nota nada.
2. **Siete clases nuevas y nativas**: `actividad`, `marca`, `convocatoria`, `referencia`, `temporada`, `ajuste`, `autorizacion`. Nada va escondido en notas.
3. **Lo prescrito y lo hecho van aparte.** `Actividad` guarda lo que pasó; cambiar el plan no la toca. Un cambio de un día es un `ajuste`, no una edición del plan.
4. **Modalidades en un catálogo** (`deporte/modalidades.ts`): añadir una es una línea.
5. **Las fórmulas tienen gramática propia** («P + 3», «T100 / 2 + 6»). No se ejecuta código.
6. **Solo un ensayo completo y válido cuenta como marca de examen**, y lo que decida el preparador manda.
7. **Migración** `20261231000002_deporte.sql`: solo añade, se puede repetir y tiene vuelta atrás probada (la función queda con la misma huella).

## Requisitos

| § | Qué | Estado | Dónde se comprueba |
|---|---|---|---|
| 2 | Perfiles editables y módulos por cliente | PROBADO | `hibrido` (un cliente de siempre no ve nada nuevo), lección `configurar-hibrido` |
| 3 | Temporada, etapas, calendario, copiar, mover, versiones | PROBADO | `hibrido`, lecciones `mover-sesion`, `dobles-sesiones`, `temporada`, `tests/importa.test.ts` (copiar semana) |
| 4 | 29 modalidades en un catálogo; añadir una es una línea | PROBADO | `tests/deporte.test.ts` |
| 5 | RPE, segundos, por lado, técnica aparte del volumen | PROBADO | `hibrido` (serie en RPE), `tests/importa.test.ts` |
| 6 y 8 | Carrera y natación: programar, registrar, adaptar la piscina | PROBADO | `hibrido`, lecciones `registrar-*`, `programar-intervalos` |
| 7 | Cronómetro que sobrevive a cerrar la app | PROBADO | `tests/crono.test.ts`, `hibrido` |
| 9 a 11 | Convocatorias, pruebas con sus campos, marcas y baremos | PROBADO | `hibrido`, `tests/deporte.test.ts`, lecciones de pruebas |
| 12 | Referencias y fórmulas | PROBADO | `tests/deporte.test.ts`, lección `referencias-ritmo` |
| 13 | Carga y avisos con sus registros | PROBADO | `hibrido`, `tests/deporte.test.ts` |
| 14 | Variantes y separación de ensayos | PROBADO | `hibrido`, `tests/deporte.test.ts` |
| 16 | Dieta por modalidad, doble sesión y prueba; días flexibles; cocinado | PROBADO | `tests/nutricion-deporte.test.ts` |
| 17 | Qué anota, cada cuánto y durante cuánto | HECHO | Ficha, «Qué necesita» |
| 18 | Hoy con varias sesiones | PROBADO | `hibrido`, `varias-sesiones` |
| 19 | Radar, semana entera, «Así lo verá» | PROBADO | lecciones `revisar-hibrido`, `asi-lo-vera` |
| 20 | Rendimiento por disciplina, bloques, informe en PDF, retos en Arena | HECHO; el PDF, a mano | lecciones `mi-rendimiento`, `rendimiento-cliente` |
| 21 | Importar JSON, Excel y CSV | PROBADO JSON y CSV en navegador; la tabla de Excel usa el mismo camino | `hibrido`, `tests/importa.test.ts` |
| 22 | FIT, GPX y TCX | PROBADO con archivos inventados | `tests/archivos.test.ts`, `docs/INTEGRACIONES.md` |
| 23 | Permisos, aislamiento, unión, sin conexión | PROBADO | `tests/servidor.test.ts` |
| 24 | Academy: 12 lecciones del atleta y 16 del preparador | PROBADO | `academia.mjs hibrido multi` |
| 25 | Las 18 pruebas obligatorias | PROBADO | `docs/ENTREGA_HIBRIDO.md` |
| 26 | Auditoría desde las dos perspectivas | HECHO | `docs/ENTREGA_HIBRIDO.md` |

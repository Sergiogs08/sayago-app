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

| § | Qué | Estado | Dónde |
|---|---|---|---|
| 2 | Perfiles editables y módulos por cliente | EN DESARROLLO | `Atleta.deporte`, `vista.ts` |
| 3 | Planificación: temporada, etapas, calendario, copiar, mover, versiones | EN DESARROLLO | `temporada`, `ajuste`, `agenda.ts` |
| 4 | Modalidades extensibles | HECHO en datos | `modalidades.ts` |
| 5 | Fuerza: RPE, tiempo, por lado, tempo, top y back-off, técnica aparte del volumen | HECHO en datos | `SeriePauta`, `bloque.ts` |
| 6 | Carrera | PROBADO el cálculo (`tests/deporte.test.ts`) | `tramos.ts`, `tiempo.ts` |
| 7 | Cronómetro | PENDIENTE | |
| 8 | Natación | PROBADO el cálculo | `tramos.ts` (`aPiscina`) |
| 9 | Convocatorias | HECHO en datos | `convocatoria` |
| 10 | Pruebas con sus campos | HECHO en datos | `CAMPOS_PRUEBA` |
| 11 | Marcas, baremos, márgenes | PROBADO el cálculo | `pruebas.ts` |
| 12 | Referencias y fórmulas | PROBADO el cálculo | `referencias.ts` |
| 13 | Carga y avisos | PROBADO el cálculo; avisos pendientes | `carga.ts` |
| 14 | Variantes y reglas | PROBADO el cálculo | `agenda.ts` |
| 16 | Nutrición por carga | PENDIENTE | |
| 17 | Seguimiento a medida | PENDIENTE | |
| 18 | Hoy con varias sesiones | PENDIENTE | |
| 19 | Panel del preparador | PENDIENTE | |
| 20 | Informes | PENDIENTE | |
| 21 | Importar JSON, Excel y CSV | EN DESARROLLO | `importaBloque.ts` |
| 22 | FIT, GPX, TCX y servicios | PENDIENTE | |
| 23 | Permisos, unión, sin conexión | HECHO; faltan las pruebas de servidor | `operaciones.ts`, migración |
| 24 | Academy | PENDIENTE, a propósito, hasta tener las pantallas | |
| 25 | 18 pruebas obligatorias | 2 a 9, 11, 13 y 17, en su parte de cálculo | |
| 26 | Auditoría final | PENDIENTE | |

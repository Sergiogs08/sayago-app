# Auditoría del 30/12/2026 sobre `73e4283`

Respuesta punto por punto. Los arreglos están en la rama de trabajo, **sin publicar**. Sin migraciones: las confirmaciones usan el registro `cumplida`, que el servidor ya admite.

| Prioridad | Hallazgo | Estado | Prueba |
|---|---|---|---|
| P0 | Cuentas de prueba con clave provisional en producción | **Abierto: necesita a Sergio.** Inventario hecho, solo lectura: siete cuentas en el mismo espacio, y la de preparador ve a todas. Sigue con clave provisional y con más de cien sesiones abiertas. No se ha cambiado ninguna clave ni cerrado ninguna sesión | consulta del 30/12 |
| P1 | La nota pide otras series que la descarga | Hecho. La sesión dice cuántas tocan y que manda la semana; el editor, el control del borrador y la ficha avisan al preparador. La rutina no se toca | `tests/auditoria.test.ts`, `auditoria` |
| P1 | Asistencia, días y series mezclados | Hecho. `ejecucion` da las tres cuentas; asistencia y resumen semanal cuentan sesiones. Cerrar con series pendientes se llama «parcial». Una sesión sin una sola serie no cuenta. Las adaptadas se miden con lo que pedían ese día | los mismos |
| P1 | Una noche de 24 h cambia la conclusión | Hecho. El valor se guarda, se pregunta y no decide hasta confirmarlo; se dice con cuántas noches | los mismos |

## Resto de puntos

| Punto | Estado |
|---|---|
| Adelantar la sesión de otro día | Hecho. Al cerrar pregunta si vale por esa o es una de más. Vale en Hoy, Entreno, semana y Arena. La dieta no cambia sola |
| Sesión abierta en día de descanso | Hecho. Hoy, Nutrición y Arena dicen lo mismo; la foto es la de la sesión y el tiempo va frente al previsto |
| Objetivo visible al calentar | Hecho |
| Visor 3D al cambiar de ángulo | Hecho. Los mandos no se mueven y la figura vuelve a verse entera. Falta probarlo con el dedo en móviles de verdad |
| «Plan, 2.377» | Hecho. «Media prevista de 14 días» |
| Periodo junto al porcentaje en Progreso | Hecho en Rendimiento y Adherencia |
| Respuestas pendientes de la revisión | Hecho. Se nombran arriba y se marcan una a una |
| Arena, semana frente a acumulado y «1 cumplidos» | Hecho |
| Radar, tareas y personas; filtro cortado en móvil | Hecho |
| Falta de datos repetida en la ficha | Hecho. Se dice una vez y con lo que falta |
| Aviso de versión sobre la cabecera | Hecho. Ahora sale abajo |
| Avisos de Supabase | Los 3 anónimos son alta, invitación y recuperación, que tienen que funcionar sin cuenta. Los 26 con cuenta comprueban el rol por dentro. Sigue apagada la protección de claves filtradas: la activa Sergio |
| Copia `respaldo_20261229` | Sin borrar. Falta que Sergio ponga fecha |

## Lo que no se puede cerrar desde aquí

Cinco personas nuevas sin ayuda, iPhone y Android de verdad, dos jornadas cronometradas y una llamada entre dos redes. `tests/servidor.test.ts` necesita Docker y no se ha repetido.

## Pruebas pasadas y pendientes

Con los arreglos puestos: tipos, 530 de unidad, y en pantalla `auditoria`, `series` (a 390), `gimnasio`, `sencilla` (a 360, 390 y 1440) y las cuatro lecciones cambiadas de Academy a 390.

**Falta repetir** el resto de `tests/e2e` a todos los anchos, sobre todo `turno`, `radar`, `colas`, `empezar`, `arena`, `dieta`, `nutricion`, `pilares`, `progreso`, `escenarios`, `anchos`, `contraste` y Academy entera. Aquí van despacio: de dos en dos y con `ANCHO` para partirlas.

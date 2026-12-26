# SAYAGO · guía de integración

Parte de `chatgpt/sayago-integrado` en una rama nueva. Compara primero con la versión más reciente de Claude. Conserva los cambios de ambos en Entreno, Progreso y el motor 3D. Evita reemplazar archivos completos y publicar en producción durante la revisión.

## Cómo probarlo

En demostración, entra como atleta en Progreso → Fuerza → Press banca → Ver logros. Elige un ejercicio con historial cerrado. En un ejercicio nuevo el panel aparece tras cerrar la primera sesión con series válidas. Abre también Entreno → Ghost. Para ver Coach DNA, entra como preparador y abre el progreso de un atleta.

| Función | Comportamiento y criterio |
|---|---|
| 1. Récords y rangos | Historial de marcas por ejercicio, cinco mejores sesiones y seis rangos relativos al primer registro comparable (+0, 5, 10, 20, 35 y 50 %). La primera sesión establece la referencia. Solo banca plana con barra añade rangos por kg reales, incluidos Avanzado 100, Élite 140 y Olympia 200. Son hitos de juego. |
| 2. Vitrina | Doce trofeos de días entrenados, constancia y banca. El cierre anticipa los desbloqueos y el guardado correcto confirma el premio. |
| 3. Experiencia y retos | 100 XP por día, 200 por semana activa, nivel cada 1000 XP. La semana en curso sigue abierta. Una pausa que cubre de lunes a domingo conserva la racha sin dar puntos por descanso. El reto semanal cuenta cada día del plan una vez si se alcanza el número previsto de series. |
| 4. Ghost | En directo y en el historial, compara a igual carga contra la sesión anterior del ejercicio o la mejor serie previa. Más repeticiones con menos RIR se señala como esfuerzo distinto. |
| 5. Tendencia | Hasta ocho referencias a la misma carga y las últimas cinco marcas. Reutiliza la propuesta de la rutina vigente cuando corresponde. |
| 6. Mapa y avatar | Seis semanas de series directas, desglose actual de indirectas y días directos, enlace al explorador 3D. El modelo 19 lleva textura derivada, ajustes de perfil, hombros, dorsales y pecho. El parecido es aproximado. Conserva la textura y las coordenadas de reposo al cambiar la malla. |
| 7. Lab | Últimos dos planes o ventanas consecutivas de 2, 4, 6 u 8 semanas. Incluye series por día entrenado, mejor serie y RIR medio con número de registros. Solo compara repeticiones entre mejores series a igual carga. |
| 8. Respuesta visual, sonora y táctil | Insignias y avisos conectados al sistema de sonido y vibración existente. Ritmo distinto por movimiento y expresión facial en los ciclos 3D. La vibración depende del dispositivo. |
| 9. Wrapped | El atleta puede compartir texto, descargar el resumen en PNG de siete días, mes o año en curso y guardar una tarjeta del último récord. |
| 10. Coach DNA | Umbrales de 3–5 sesiones, caída de 1–3 repeticiones y RIR de 0–2. Detecta caídas sostenidas, estabilidad, más reserva, esfuerzo alto o datos ausentes. Preferencias locales por preparador, atleta y ejercicio. Las alertas nunca editan la rutina. |

## Dónde intervenir

- `src/progreso/motor.ts` y `criterios.ts` calculan resultados a partir del historial. No hay tabla de puntuaciones ni clasificaciones entre usuarios. Al corregir o borrar series se recalculan los logros.
- `src/progreso/Pulso.tsx`, `Trofeos.tsx` y `pulso.css` se integran en `src/atleta/Progreso.tsx`. `EnSesion.tsx` se monta en `src/atleta/Entreno.tsx`. Mantén las preferencias separadas por usuario y el acceso según rol.
- `src/maniqui/retrato.ts`, `personal19.webp` y `vida.ts` contienen los ajustes de aspecto y movimiento. No subir fotografías originales. Comprobar la misma deformación en sombras y en la pasada visible.
- Revisar `tests/pulso.test.ts` y `tests/ritmo-maniqui.test.ts`. Ejecutar `npm test` y `npm run build` con los recursos completos antes de integrar.

## Validación y prioridades

La copia local compiló con TypeScript y Vite PWA. Pasaron 31 pruebas de cuatro archivos. Se excluyó la comprobación de fotos del catálogo porque faltaban esos recursos locales. El test de ciclos recorre los 238 ejercicios y comprueba continuidad matemática. Falta validar visualmente cada agarre, apoyo y trayectoria. En Chromium se probaron ambos roles, la persistencia de ajustes, las dos descargas PNG, Ghost y el cierre. El panel no desbordó a 320, 390 ni 1280 px.

1. Repetir en Safari de iPhone con el catálogo completo, en modo avión y después de sincronizar. Comprobar que editar y borrar una serie revierte marcas sin duplicar XP, y que un guardado fallido no confirma el premio.
2. Contrastar las marcas instantáneas de Entreno con el historial recalculado, especialmente en asistencia, cambios de peso corporal y sesiones reabiertas. Ahora el histórico usa la referencia corporal actual. Priorizar el peso de cada fecha si existe.
3. Revisar rostro de frente y perfil, iluminación y manos en banca, sentadilla, jalón y prensa. Medir fluidez en dispositivo físico antes de aumentar la complejidad.
4. Si se amplían los rangos absolutos, definir criterios aprobados por ejercicio y variante. Mantener separadas máquinas, barra y asistencia. Sincronizar reglas de Coach DNA solo con controles de acceso y pruebas de aislamiento.

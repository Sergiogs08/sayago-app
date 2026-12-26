# Auditoría integral (26/12/2026)

Punto de restauración: etiqueta local `antes-de-auditoria` (la versión publicada antes de empezar). Publicada el 26/12/2026 con permiso de Sergio, junto con la migración `20261226000003_escala.sql`. Los registros de la base real quedaron idénticos (misma huella antes y después).

Gravedad: **A** pérdida de datos, bloqueo o cifra que engaña; **B** molesta de verdad; **C** acabado.

## Encontrado y arreglado

| | Problema | Arreglo | Cómo se ha comprobado |
|---|---|---|---|
| A | Con 100 clientes de un año, la primera descarga se cortaba por tiempo; con 15 tardaba 19,5 s | El permiso se comprueba una vez por persona, no por fila, y con las mismas reglas | `tests/servidor.test.ts`, medidas abajo |
| A | Cambiar la rutina o la dieta reescribía las cifras de semanas pasadas (adherencia y tipo de día se medían con el plan de hoy) | Cada día se mide con el plan que estaba vigente | `tests/historial.test.ts` |
| A | Una petición sin respuesta dejaba parada la sincronización sin límite de tiempo | A los 20 s se da por perdida y se repite. Fotos y vídeos, sin límite | `tests/e2e/fallos.mjs`: fallaba antes, pasa ahora |
| A | Dominadas y fondos con lastre solo contaban el lastre, y en las máquinas asistidas más ayuda parecía más fuerza | Cuenta el peso de la persona más el lastre o menos la ayuda; si no se sabe el peso, se compara por repeticiones | `tests/fuerza.test.ts` |
| A | Un mensaje que el servidor no admite frenaba todos los siguientes | Se marca ese y siguen los demás; se puede reintentar | `tests/almacen.test.ts` |
| B | Si no se podía renovar el acceso por un corte, el código lo trataba como acceso caducado | Un corte se trata como falta de conexión | `tests/e2e/fallos.mjs`, `tests/fallos.test.ts` |
| B | El ritmo de peso salía distinto en Progreso y en el ajuste de dieta | Una sola cuenta: tendencia de 21 días con datos suficientes | `tests/copiloto.test.ts` |
| B | Un aviso de estancamiento podía salir en plena definición, cuando mantener ya es el objetivo | La fase cambia el criterio | `tests/historial.test.ts` |
| B | En el móvil el preparador no tenía buscador (solo Ctrl K) | Lupa en la cabecera | `tests/e2e/turno.mjs` a 360 y 390 |
| B | Fechas cortadas en formularios, barras de volumen sin alinear, rutina del preparador sin series ni repeticiones | Corregido | Capturas a 390 y 1440 |
| C | La mancuerna entraba 4 cm en el cuello en el curl concentrado y 3 cm en el muslo en la zancada lateral | Recorrido hasta 110° y mano por delante de la pierna | `tools/maniqui/choques.mts`: sin choque |
| C | «Sesiones» flotaba en media pantalla vacía en escritorio; resplandor bajo la pestaña activa; insignias de más; filete cortado en las tablas | Corregido | Capturas |
| C | Propuestas de diseño antiguas y dos tipografías sin uso en el proyecto | Fuera | `tsc`, compilación |

Revisado y correcto, sin cambios: permisos por fila de todas las tablas, dos móviles anotando el mismo día (se une campo a campo), 186 alimentos (los que se apartan de 4/4/9 son bebidas con alcohol y alimentos con mucha fibra), porciones y sumas en centésimas enteras, crudo y cocido con factor avisado, lista de la compra, foco de teclado visible y nombres accesibles en 24 pantallas.

## Rendimiento, antes y después
Base local con clientes ficticios de un año; navegador a 390 px con el procesador frenado 4 veces.

| | Antes | Después |
|---|---|---|
| Primera descarga, 15 clientes | 19,5 s | 1,1 s |
| Primera descarga, 100 clientes | se cortaba | 8,3 s |
| Leer mensajes | 399 ms | 7 ms |
| Calcular los avisos, 15 / 100 clientes | 224 / 1.370 ms | 26 / 135 ms, y después 0 |
| Media móvil de peso | 37 ms | 1 ms |
| Entrar con 100 clientes hasta ver lo pendiente | no entraba | 1,1 s |

El archivo principal pesa 248 kB comprimido. No se ha partido: casi el 40 % es React y la biblioteca de ejercicios, y el resto son las pantallas del atleta, que tienen que estar sin conexión.

## Frente a otras aplicaciones
Solo lo que se ha podido leer en fuentes públicas (diciembre de 2026); no se han usado sus aplicaciones.
- **Hevy Coach**: sus usuarios echan en falta nutrición, y que el programa se ajuste con lo entrenado. SAYAGO tiene las dos cosas, y es el preparador quien aprueba. Registrar una serie cuesta un toque con los valores ya puestos, y el descanso arranca solo.
- **Strong**: muy centrado en registrar y con reloj. SAYAGO no tiene aplicación de reloj: una web instalada no puede.
- **Trainerize y Everfit**: ofrecen cobros, grupos y hábitos. Los cobros no se han añadido: son un servicio de pago y una decisión de negocio.
- **MyFitnessPal**: diario, escáner, recetas y repetir comidas ya están. Su base de productos es mayor.

## Notas
De 0 a 10. Donde no llega a 9 se dice qué falta; no se redondea hacia arriba.

| Apartado | Nota | Por qué |
|---|---|---|
| Diseño visual | 9 | Las pantallas principales, miradas en claro y oscuro; contraste mínimo 5,12 |
| Identidad de marca | 9 | Figura, cifras gigantes, un solo acento y una sola letra |
| Experiencia móvil | 8 | Cuatro móviles emulados sin fallos. Falta un iPhone y un Android de verdad |
| Facilidad de uso | 9 | Un toque por serie; falta ver a clientes usándola |
| Experiencia del entrenador | 9 | Pendientes por urgencia, buscador en el móvil, 100 clientes fluidos |
| Experiencia del cliente | 8 | Recorrido entero probado, pero con personas ficticias |
| Calidad del entrenamiento | 9 | Cuentas de fuerza corregidas y con prueba |
| Calidad nutricional | 9 | Cuentas exactas; el catálogo abierto puede tener errores |
| Anatomía y animaciones | 8 | 238 ejercicios con mecánica propia; quedan roces de mancuerna de hasta 2 cm en unos pocos, y de hasta 4,5 cm donde el cuerpo aprieta un cojín o una correa; la figura es un modelo propio, no el que eligió Sergio |
| Rendimiento | 8 | Datos medidos; la fluidez del 3D en un teléfono, no |
| Seguridad | 7 | Permisos probados y sin huecos encontrados. Las contraseñas de las cuentas reales son iguales al usuario |
| Estabilidad | 9 | Seis fallos de servidor provocados, sin perder nada |
| Arquitectura | 9 | Local primero, reglas en la base, cuentas separadas de las pantallas |
| Mantenibilidad | 8 | 276 pruebas y decisiones escritas; hay líneas de código demasiado largas |
| Escalabilidad | 8 | 100 clientes medidos. El plan gratuito tiene 500 MB de base: con unas 115 personas la copia diaria ocupa 37 MB y se guardan siete |
| Accesibilidad | 9 | Teclado, nombres, contraste y tamaños medidos; falta un lector de pantalla real |
| Preparación comercial | 7 | Faltan contraseñas propias, el responsable real de los datos y la prueba en teléfonos |

## Pruebas de la versión final
276 pruebas (dominio y servidor); asesoría con tres cuentas; avisos; fallos del servidor; versión publicada y sin conexión; actualización de la app instalada; series a 360, 390 y 1440; 893 mandos a 390 px y 888 a 1440; cuatro móviles emulados; contraste en los dos temas; cámara, escáner, etiquetas, medidas, pausas, nutrición y movimiento.

## Pendiente
Depende de personas: contraseñas propias (empezando por la del preparador), responsable real de los datos en Ajustes, probar en un iPhone y un Android, el modelo en GLB si se quiere esa figura, y que cada cliente dé su permiso.

Técnico, sin prisa con 15 clientes: la copia completa de 100 clientes tarda 5,5 s y el límite es 8; al acercarse a ese número, hacerla por partes. Tras un corte del servicio de acceso, la app puede tardar en torno a un minuto en volver a intentarlo sola. Quedan dos avisos moderados de `npm audit` en herramientas de compilación (`glob`, `minimatch`), que no llegan a la app; lo que se instala en producción da 0.

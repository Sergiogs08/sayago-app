# Pendientes

31/12/2026. Contexto en `docs/CONTINUIDAD.md`.

## P0. Impiden utilizar la aplicación

Ninguna conocida. Publicada el 31/12/2026.

## P1. Necesarias antes de incorporar clientes

| Qué | Archivos | Estado | Falta | Hecho cuando |
|---|---|---|---|---|
| Probar la versión del 31/12/2026 en un iPhone y un Android de verdad | `src/ui/PaginaInstalar.tsx`, `src/ui/Acceso.tsx` | La versión anterior se ha usado en iPhone, con avisos. La nueva, solo simulada. En Android no consta ningún uso | Enlace desde WhatsApp, instalar, código, cuenta, avisos y un entreno en modo avión | Los pasos salen sin ayuda en los dos |
| Cuentas de prueba | Base real | Sergio confirmó el 31/12/2026 que las siete cuentas son de pruebas: no hay clientes reales. No se ha borrado ninguna | Su permiso expreso para borrar, y cuáles. Quien siga con contraseña provisional la cambia al entrar | Antes del primer cliente solo quedan las que él quiera |
| Tarifas | *Negocio*, *Poner tarifa a varios* | Hecho; nadie viene marcado | Marcar como prueba las cuentas que se queden, y poner la tarifa a cada cliente que entre | Nadie sale en «sin acuerdo» |
| Repositorio público | GitHub | Sin claves ni datos de clientes, pero se ve el código | Decidir si pasa a privado | Decidido |

## P2. Mejoras de productividad

| Qué | Archivos | Estado | Falta | Hecho cuando |
|---|---|---|---|---|
| Bloques por repasar | *Biblioteca, Rutinas, Por repasar* | 17 de 278: la hoja original no dice toda la pauta. No se proponen solos salvo que toque en su ruta, y piden revisión | Que Sergio diga la pauta que falta | Quedan en «Listas» |
| Planes de la biblioteca en un entreno real | `src/dominio/rutas.ts` | Probado con gente inventada | Un bloque entero con una persona | Hecho un bloque sin corregir la pauta |
| Salud desde Atajos de iPhone | `src/salud/`, `src/dominio/importar.ts` | Investigado, sin hacer | Leer el texto que copia el atajo (fecha, pasos, sueño, peso), enseñarlo antes de guardar y la guía para crearlo | Un texto de ejemplo entra sin duplicar días |
| Abrir el Radar con 100 clientes | `src/datos/almacen.ts`, `src/dominio/pendientes.ts` | 5,8 s en un móvil lento simulado. Con 30, 2,6 s | No calcular todas las propuestas al abrir | Menos de 3 s con 100 |
| Tiempo por cliente en varios dispositivos | `src/equipo/tiempos.ts` | Se mide y se queda en cada dispositivo | Guardarlo en su cuenta | El mismo total en móvil y ordenador |
| Ver otra vez el enlace de una invitación | `src/equipo/Invitaciones.tsx` | Solo se guarda la huella: hay que crear uno nuevo | Decidir si compensa guardarlo en el dispositivo | Decidido |

## P3. Mejoras futuras

| Qué | Archivos | Estado | Falta | Hecho cuando |
|---|---|---|---|---|
| APK para Android fuera de la tienda | `android/`, `.github/workflows/moviles.yml` | Compila sin firmar | Clave de firma de Sergio, verificación de desarrollador y comprobar Health Connect | Se instala y lee pasos en un móvil |
| Otras modalidades de asesoría | `src/dominio/cuotas.ts` | El acuerdo ya admite importe y periodicidad | Un nombre de modalidad y sus límites | Dos modalidades conviven |
| Reducir el código inicial | `src/ui/App.tsx` | 232 KB comprimido | Sacar el catálogo de ejercicios del arranque | Menos de 180 KB |

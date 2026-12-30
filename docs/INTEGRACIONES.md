# Relojes y servicios deportivos

La app funciona entera sin reloj: el registro a mano y el cronómetro son lo principal.

## Lo que funciona hoy

| Qué | Cómo | Probado |
|---|---|---|
| Archivos **FIT**, **GPX** y **TCX** | En el registro de una sesión, «Traer del reloj». Se leen en el dispositivo; no se guardan ni el archivo ni las coordenadas | `tests/archivos.test.ts`, con archivos construidos a mano. **Falta probarlo con archivos de relojes reales** |

Rellena distancia, tiempo en marcha, duración, pulso y desnivel, y solo donde no haya nada escrito. Las vueltas pasan a ser los tiempos de cada serie solo si coinciden en número y en distancia (con un 5 % de margen) con lo previsto.

## Lo que no está hecho, y qué hace falta

Ninguno de estos servicios está conectado, y la app no los menciona. Los requisitos pueden haber cambiado: compruébalos en la web de cada uno antes de empezar.

| Servicio | Qué pide | Encaje con SAYAGO |
|---|---|---|
| Strava | Registrar una aplicación y aceptar su contrato de API. Acceso con OAuth y claves en el servidor | Posible con una función de servidor. Sus condiciones limitan enseñar los datos de una persona a otra: hay que leerlas antes, porque aquí los ve el preparador |
| Polar (AccessLink) | Registrar una aplicación. OAuth | Posible con una función de servidor |
| Garmin | Solicitud y aprobación en su programa para desarrolladores. OAuth y recepción de avisos en un servidor | Posible si aprueban la solicitud |
| COROS | Acuerdo como socio | Depende de ellos |
| Apple Health | Solo desde una app nativa de iPhone | Una web instalada no puede leerlo |
| Health Connect | Solo desde una app nativa de Android | Una web instalada no puede leerlo |

## Dónde se enchufa

`src/dominio/deporte/archivos.ts` devuelve siempre la misma forma, `DeReloj`. Un servicio nuevo solo tiene que producirla: el registro, la carga, las referencias y el historial no cambian.

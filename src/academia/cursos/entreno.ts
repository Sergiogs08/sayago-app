import type { Curso, Paso } from '../tipos.ts'

const ABRE: Paso = { t: 'Abrir la sesión.', en: 'boton:Empezar', haz: 'pulsa', hasta: 'boton:Ejercicio siguiente' }
export const LISTO: Paso[] = [ABRE, { t: 'Saltar la aproximación.', en: 'boton:Saltar', haz: 'pulsa', opcional: true }]
export const pon = (kg: string, reps: string): Paso[] => [{ t: 'Carga.', en: ['campo:Kilos', 'campo:Lastre'], haz: { escribe: kg } }, { t: 'Repeticiones.', en: 'campo:Repeticiones', haz: { escribe: reps } }]
const serie = (rir = '2'): Paso => ({ t: 'Guardar.', en: `boton:Guardar con RIR ${rir}`, haz: 'pulsa', hasta: 'boton:Editar serie 1' })
const EN = ['/entreno/', '/entreno']

export const ENTRENO: Curso = { id: 'entreno', t: 'Entrenamiento', s: 'Leer la pauta, registrar cada serie con precisión y cerrar la sesión.', rol: 'atleta', lecciones: [
  { id: 'sesion-entera', t: 'Una sesión completa', s: 'El recorrido entero: abrir, calentar, registrar, descansar, corregir, consultar y cerrar.', desde: '/hoy', sale: EN, claves: 'empezar entrenar registrar serie primera vez como funciona comenzar sesion', pasos: [
    { t: 'La portada muestra la sesión que tienes programada hoy. Ábrela.', pq: 'La sesión que abres queda ligada a la versión de la rutina que está activa ese día.', en: 'boton:Empezar', haz: 'pulsa', hasta: 'boton:Ejercicio siguiente' },
    { t: 'Primer ejercicio. La pauta fija series, rango de repeticiones y esfuerzo.', en: 'titulo:Press banca' },
    { t: 'Antes de las series de trabajo hay una escala de aproximación. Marca la primera como hecha.', pq: 'Preparan el gesto y la articulación. No cuentan como series de trabajo ni suman volumen.', en: 'boton:Aproximación 1', haz: 'pulsa' },
    { t: 'En esta práctica, omite las restantes.', en: 'boton:Saltar', haz: 'pulsa' },
    { t: 'Registra la carga que has movido.', en: 'campo:Kilos', haz: { escribe: '40' } },
    { t: 'Registra las repeticiones que has completado con técnica correcta.', pq: 'Anota las que han salido, no las que pedía la pauta. La carga de la próxima sesión se calcula con este dato.', en: 'campo:Repeticiones', haz: { escribe: '8' } },
    { t: 'Queda valorar el esfuerzo. RIR son las repeticiones que te quedaban en reserva. Has hecho 8 y habrías llegado a 10. ¿Qué RIR corresponde?', pregunta: { op: ['RIR 0', 'RIR 2', 'RIR 10'], bien: 1, porque: '10 posibles menos 8 hechas son 2 en reserva. RIR 0 significa que no salía ni una más.' } },
    { t: 'Al elegir el RIR se guarda la serie. Pulsa el 2.', en: 'boton:Guardar con RIR 2', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
    { t: 'El descanso previsto empieza a contar solo. Prolóngalo 15 segundos.', pq: 'Ampliarlo es razonable si aún no has recuperado: una serie hecha sin recuperar rinde menos y falsea la comparación.', en: 'boton:Añadir 15 segundos', haz: 'pulsa' },
    { t: 'Da por terminado el descanso.', en: 'boton:Saltar descanso', haz: 'pulsa' },
    { t: 'Un dato mal apuntado se corrige sobre la propia serie. Ábrela.', en: 'boton:Editar serie 1', haz: 'pulsa', hasta: 'boton:Guardar' },
    { t: 'Cambia las repeticiones a 9.', en: 'campo:Repeticiones', haz: { escribe: '9' } },
    { t: 'Guarda la corrección.', en: 'boton:Guardar', haz: 'pulsa' },
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'Consulta lo que hiciste en este ejercicio en sesiones anteriores.', en: 'boton:Otros días', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Cada fecha recoge sus series, con carga, repeticiones y RIR. Ciérralo.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'Al acabar el trabajo previsto, cierra la sesión.', pq: 'Puede cerrarse con series pendientes. Quedarán como no hechas, que también es información útil para tu preparador.', en: 'boton:Terminar entreno', haz: 'pulsa', hasta: 'boton:7' },
    { t: 'Valora la sesión en conjunto, de 1 a 10. En esta práctica, 7.', pq: 'Es una medida distinta del RIR: recoge la fatiga global, no la de una serie.', en: 'boton:7', haz: 'pulsa' },
    { t: 'Indica si has tenido alguna molestia. Si respondes que sí, se abre una casilla para decir dónde.', en: 'boton:No', haz: 'pulsa' },
    { t: 'Nada queda cerrado hasta que pulsas Terminar.', en: 'boton:Terminar', haz: 'pulsa' },
  ], criterio: 'Un registro sirve si otra persona puede reconstruir la serie con él: carga, repeticiones reales y margen.', error: 'Copiar las repeticiones de la pauta en lugar de las hechas.' },

  { id: 'leer-rutina', t: 'Interpretar la rutina', s: 'Qué indica cada línea de la programación.', desde: '/entreno', sale: EN, claves: 'plan rutina ejercicios series ver dias torso pierna', pasos: [
    { t: 'Se abre siempre en la sesión que toca: la que tienes a medias, la de hoy o la próxima. Debajo, ejercicios, series y tiempo aproximado.', en: 'titulo:Torso A' },
    { t: 'Despliega las semanas del bloque.', en: 'boton:Las semanas del bloque', haz: 'pulsa', opcional: true },
    { t: 'Cada barra es una semana. Su altura representa las series totales.', pq: 'Permite anticipar las semanas de más trabajo y la de descarga.', en: 'boton:semana 4' },
    { t: 'Los demás días están debajo. Abre Pierna A.', en: 'boton:Pierna A', haz: 'pulsa' },
    { t: 'Cada ejercicio indica series × repeticiones y RIR. En la vista completa verás «4 × 6–8 RIR 1»: cuatro series de entre 6 y 8 repeticiones, dejando una en reserva. En la sencilla se lee «4 series de 6 a 8» y el RIR aparece al entrenar.', en: 'titulo:Pierna A' },
    { t: 'La pauta es «3 × 10–12 RIR 2». Completas 12 y podías hacer 4 más. ¿Cómo ha quedado la serie?', pregunta: { op: ['Correcta: he llegado a 12', 'Demasiado ligera', 'Demasiado pesada'], bien: 1, porque: 'Has cumplido repeticiones, pero con RIR 4 en vez de 2. La carga se queda corta.' } },
  ], criterio: 'La pauta tiene dos condiciones, repeticiones y RIR. Una serie se ajusta cuando cumple las dos.' },

  { id: 'semanas-bloque', t: 'Semanas y bloque de entrenamiento', s: 'Cómo evoluciona la exigencia a lo largo del bloque.', desde: '/entreno', nivel: 2, claves: 'mesociclo bloque semana fase consolidacion pico progresion', pasos: [
    { t: 'Despliega las semanas del bloque.', en: 'boton:Las semanas del bloque', haz: 'pulsa', opcional: true },
    { t: 'Consulta la semana 1.', en: 'boton:semana 1', haz: 'pulsa' },
    { t: 'Es la semana de referencias: se fijan las cargas de partida con margen amplio.', en: 'titulo:Semana 1 de 6' },
    { t: 'Ahora la semana 5.', en: 'boton:semana 5', haz: 'pulsa' },
    { t: 'Mismas series con menos margen. El esfuerzo sube aunque el volumen no cambie.', en: 'titulo:Semana 5 de 6' },
    { t: 'Y la 6.', en: 'boton:semana 6', haz: 'pulsa' },
    { t: 'La descarga reduce series y aleja del fallo para disipar la fatiga acumulada.', en: 'titulo:Semana 6 de 6' },
    { t: '¿Por qué las primeras semanas no se hacen al máximo?', pregunta: { op: ['Para dejar margen de progresión en el bloque', 'Porque el volumen es menor', 'Porque no cuentan'], bien: 0, porque: 'Si se empieza sin reserva, no queda cómo progresar y la fatiga llega antes que la mejora.' } },
  ], criterio: 'Consulta la semana antes de juzgar una sesión: la misma carga puede ser correcta en la 1 e insuficiente en la 5.' },

  { id: 'rangos', t: 'Rangos de repeticiones y progresión', s: 'Cuándo sumar repeticiones y cuándo subir la carga.', desde: '/hoy', previa: LISTO, sale: EN, nivel: 2, claves: 'doble progresion subir peso cuando rango repeticiones', pasos: [
    { t: 'El objetivo completo del ejercicio está aquí: 4 × 6–8 RIR 1.', en: 'titulo:Objetivo' },
    { t: 'Con una carga dada, primero se avanza en repeticiones dentro del rango. Al alcanzar el límite superior en todas las series con el RIR previsto, se sube la carga y se vuelve al límite inferior.' },
    { t: 'Sesión: 80 kg, series de 8, 8, 7 y 6, todas a RIR 1. ¿Qué toca la próxima vez?', pregunta: { op: ['Subir a 82,5 kg', 'Mantener 80 kg y buscar repeticiones', 'Bajar a 77,5 kg'], bien: 1, porque: 'Todavía hay dos series por debajo de 8. Subir ahora sacaría del rango a las últimas.' } },
    { t: 'Sesión siguiente: 80 kg, 8, 8, 8 y 8, a RIR 1. ¿Y ahora?', pregunta: { op: ['Subir el salto mínimo de carga', 'Mantener y hacer 9', 'Añadir una serie'], bien: 0, porque: 'El rango está completo en las cuatro. Se sube el mínimo que permita el material y se parte de 6.' } },
  ], criterio: 'Sube cuando completes el rango en todas las series con el RIR indicado, no cuando la primera salga bien.', error: 'Subir la carga acortando el recorrido o gastando toda la reserva.' },

  { id: 'cargas', t: 'Registrar la carga', s: 'Escribirla, ajustarla con los botones y usar la referencia anterior.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'peso kilos kg cargar discos barra introducir', pasos: [
    { t: 'La carga aparece rellena con tu última referencia. Súbela dos saltos.', pq: 'Cada pulsación suma el salto propio del ejercicio, el mínimo que permite su material.', en: 'boton:Subir kilos', haz: 'pulsa', veces: 2 },
    { t: 'También puedes escribirla.', en: 'campo:Kilos', haz: { escribe: '60' } },
    { t: 'Con barra se registra el total: barra más discos. ¿Barra de 20 kg con 20 kg por lado?', pregunta: { op: ['20 kg', '40 kg', '60 kg'], bien: 2, porque: '20 de barra más 20 y 20 de discos.' } },
    { t: 'En mancuernas se registra el peso de una sola mancuerna. Coges dos de 14 kg. ¿Qué anotas?', pregunta: { op: ['14 kg', '28 kg'], bien: 0, porque: 'Siempre una. Lo importante es usar el mismo criterio en todas las sesiones.' } },
  ], criterio: 'El criterio de registro no puede cambiar de una sesión a otra: si cambia, la progresión que ves no es real.', error: 'Contar unas veces la barra y otras no.' },

  { id: 'repeticiones', t: 'Registrar repeticiones', s: 'Qué cuenta como repetición válida.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'reps repeticiones contar', pasos: [
    { t: 'Ajusta las repeticiones con los botones.', en: 'boton:Bajar repeticiones', haz: 'pulsa' },
    { t: 'O escríbelas.', en: 'campo:Repeticiones', haz: { escribe: '7' } },
    { t: 'Haces 7 repeticiones completas y una octava a medio recorrido. ¿Qué registras?', pregunta: { op: ['7', '8', '7,5'], bien: 0, porque: 'Solo cuentan las de recorrido completo. La parcial no es comparable con las demás.' } },
    { t: 'Guarda la serie con RIR 0: no salía otra completa.', en: 'boton:Guardar con RIR 0', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
  ], criterio: 'Una repetición cuenta si repite el recorrido y el control de las demás.' },

  { id: 'rir', t: 'Estimar el RIR', s: 'Medir el esfuerzo con las repeticiones en reserva.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], sale: EN, claves: 'rir reserva esfuerzo fallo cuantas podias', pasos: [
    { t: 'La cifra remarcada es la que pide tu preparador. Registra la tuya, coincida o no.', en: ['css:.guarda-rir'] },
    { t: 'Terminas una serie de 10 con la última lenta pero limpia. Crees que salía una más. ¿RIR?', pregunta: { op: ['0', '1', '3'], bien: 1, porque: 'Una en reserva es RIR 1.' } },
    { t: 'Intentas la undécima y se queda a mitad. ¿RIR de la serie?', pregunta: { op: ['0', '1', 'No se registra'], bien: 0, porque: 'Has llegado al fallo. Se registran 10 repeticiones con RIR 0.' } },
    { t: '¿Podías hacer cuatro o más? Pulsa 4+ y elige la cifra exacta, hasta 7.', pq: 'Un RIR 6 y un RIR 4 no son lo mismo: dicen cuánto se ha quedado corta la carga.', en: 'css:.guarda-rir' },
    { t: 'La señal más fiable es la velocidad: a medida que te acercas al fallo, la fase de subida se frena sin que tú lo decidas.' },
    { t: 'Guarda con RIR 1.', en: 'boton:Guardar con RIR 1', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
  ], criterio: 'Decide el RIR al soltar la carga, no minutos después, y a partir de la velocidad de la última repetición.', error: 'Registrar siempre el RIR pautado. Impide detectar que una carga se ha quedado corta o larga.' },

  { id: 'sin-rir', t: 'Guardar sin RIR', s: 'Qué hacer cuando no puedes estimar el margen.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], claves: 'no se rir desconocido', pasos: [
    { t: 'Si no puedes estimarlo, déjalo sin dato.', pq: 'Un RIR inventado altera las recomendaciones. Un hueco se trata como lo que es: información que falta.', en: 'boton:Guardar sin RIR', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
    { t: 'La serie conserva carga y repeticiones. El RIR puede añadirse después, al corregirla.', en: 'boton:Editar serie 1' },
  ], criterio: 'Es preferible un dato ausente a uno supuesto.' },

  { id: 'rpe', t: 'RIR y RPE: equivalencia', s: 'Cómo traducir entre las dos escalas de esfuerzo.', desde: '/hoy', previa: LISTO, nivel: 2, claves: 'rpe escala borg percepcion esfuerzo equivalencia', pasos: [
    { t: 'SAYAGO trabaja con RIR. En otros programas verás RPE, una escala de esfuerzo hasta 10. En series de fuerza, RPE = 10 − RIR.' },
    { t: '¿A qué RIR equivale un RPE 8?', pregunta: { op: ['RIR 0', 'RIR 2', 'RIR 8'], bien: 1, porque: '10 − 8 = 2 repeticiones en reserva.' } },
    { t: '¿Y RIR 0?', pregunta: { op: ['RPE 0', 'RPE 9', 'RPE 10'], bien: 2, porque: 'Sin reserva, esfuerzo máximo: RPE 10.' } },
    { t: 'La valoración de 1 a 10 al cerrar la sesión es otra cosa: mide el entrenamiento completo, no una serie.' },
  ], criterio: 'RIR y RPE miden lo mismo en sentido contrario. La valoración de la sesión no se convierte a RIR.' },

  { id: 'aproximacion', t: 'Series de aproximación', s: 'Preparar la primera serie de trabajo sin gastar energía.', desde: '/hoy', previa: [ABRE], sale: EN, claves: 'calentar calentamiento aproximacion entrar en calor', pasos: [
    { t: 'La escala parte de tu carga de trabajo: más repeticiones con poco peso, menos según sube.', en: 'boton:Aproximación 1' },
    { t: 'Marca la primera.', en: 'boton:Aproximación 1', haz: 'pulsa' },
    { t: 'La segunda.', en: 'boton:Aproximación 2', haz: 'pulsa' },
    { t: 'Y la tercera. La pantalla pasa a la serie de trabajo.', en: 'boton:Aproximación 3', haz: 'pulsa' },
    { t: 'En la última aproximación notas que se frena la barra. ¿Qué significa?', pregunta: { op: ['Es lo que se busca', 'La escala o la carga prevista son excesivas hoy', 'Hay que repetirla'], bien: 1, porque: 'Una aproximación no debe acercarse al fallo. Si cuesta, revisa la carga de trabajo antes de seguir.' } },
  ], criterio: 'Deben dejar el gesto claro y la zona preparada, nunca cansancio.', error: 'Registrar las aproximaciones como series de trabajo.' },

  { id: 'descanso', t: 'Descanso entre series', s: 'Leer, ampliar, recortar y omitir el temporizador.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8'), serie()], sale: EN, claves: 'temporizador cronometro tiempo pausa descansar modificar', pasos: [
    { t: 'El tiempo previsto depende del ejercicio. El tiempo corre aunque bloquees el móvil o salgas de la app.', en: ['css:.descanso', 'boton:Saltar descanso'] },
    { t: 'Amplíalo 15 segundos.', en: 'boton:Añadir 15 segundos', haz: 'pulsa' },
    { t: 'Redúcelo 15 segundos.', en: 'boton:Quitar 15 segundos', haz: 'pulsa' },
    { t: 'En una sentadilla pesada recortas el descanso de 3 minutos a 1. ¿Qué cabe esperar?', pregunta: { op: ['Menos repeticiones en la siguiente', 'Más fuerza a largo plazo', 'Ningún efecto'], bien: 0, porque: 'La recuperación es incompleta y cae el rendimiento, así que esa serie deja de ser comparable.' } },
    { t: 'Omite el resto.', en: 'boton:Saltar descanso', haz: 'pulsa' },
  ], criterio: 'Empieza la serie cuando la respiración se haya normalizado y puedas repetir el rendimiento, aunque el tiempo ya haya terminado.' },

  { id: 'corregir-serie', t: 'Corregir una serie', s: 'Modificar carga, repeticiones o RIR ya guardados.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8'), serie(), { t: '', en: 'boton:Saltar descanso', haz: 'pulsa' }], sale: EN, claves: 'editar cambiar modificar equivocado error serie mal', pasos: [
    { t: 'Abre la serie registrada.', en: 'boton:Editar serie 1', haz: 'pulsa', hasta: 'boton:Guardar' },
    { t: 'Corrige la carga.', en: 'campo:Kilos', haz: { escribe: '62.5' } },
    { t: 'Al editar aparece también el RIR. Bájalo a 1.', en: 'boton:Bajar RIR', haz: 'pulsa' },
    { t: 'Guarda.', en: 'boton:Guardar', haz: 'pulsa' },
    { t: 'La tabla muestra ya el valor corregido.', en: 'boton:Editar serie 1' },
  ], criterio: 'Corrige en cuanto lo detectes: las propuestas de carga se recalculan con el dato nuevo.' },

  { id: 'borrar-serie', t: 'Eliminar una serie', s: 'Retirar una serie que no se hizo.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8'), serie(), { t: '', en: 'boton:Saltar descanso', haz: 'pulsa' }], sale: EN, claves: 'borrar eliminar quitar serie', pasos: [
    { t: 'Elimina la serie 1.', en: 'boton:Borrar serie 1', haz: 'pulsa', hasta: 'boton:Borrar' },
    { t: 'Se pide confirmación porque no se puede deshacer.', en: ['boton:Borrar'], haz: 'pulsa' },
    { t: 'El contador vuelve a la serie 1.', en: 'titulo:Press banca' },
  ], criterio: 'Elimina solo lo que no ocurrió. Una serie mala se conserva: es un dato.' },

  { id: 'moverse', t: 'Moverse entre ejercicios', s: 'Avanzar, volver y alterar el orden previsto.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'siguiente anterior ejercicio orden saltar alternar superserie biserie', pasos: [
    { t: 'Pasa al segundo ejercicio.', en: 'boton:Ejercicio siguiente', haz: 'pulsa' },
    { t: 'Vuelve al primero. No se pierde nada de lo registrado.', en: 'boton:Ejercicio anterior', haz: 'pulsa' },
    { t: 'El orden importa: lo que va primero se hace más fresco. Si lo cambias a menudo, las sesiones dejan de ser comparables entre sí.' },
  ], criterio: 'Altera el orden cuando el material esté ocupado, y vuelve al previsto en cuanto puedas.' },

  { id: 'cambiar-ejercicio', t: 'Sustituir un ejercicio', s: 'Cambiarlo por hoy cuando el material está ocupado.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'cambiar ejercicio otro maquina ocupada sustituir alternativa', pasos: [
    { t: 'Abre las alternativas.', en: 'boton:Cambiar Press banca', haz: 'pulsa', hasta: 'boton:Está ocupado' },
    { t: 'Indica el motivo.', pq: 'Si es una molestia, las alternativas cambian y tu preparador recibe un aviso. Si solo está ocupado, verá lo que has hecho al revisar la sesión.', en: 'boton:Está ocupado', haz: 'pulsa' },
    { t: 'Las opciones trabajan la misma musculatura. Elige el press plano con mancuernas.', en: 'boton:Press plano con mancuernas', haz: 'pulsa', hasta: 'titulo:Press plano' },
    { t: 'Trabajabas a 80 kg en barra. ¿Con qué empiezas en mancuernas?', pregunta: { op: ['Dos de 40 kg', 'Una carga que cumpla el rango con el RIR pautado', 'Lo mismo que ayer'], bien: 1, porque: 'Las cargas no se trasladan entre ejercicios. Guían las repeticiones y el RIR.' } },
  ], criterio: 'El cambio vale para esta sesión. La rutina no se modifica.', error: 'Comparar la carga del sustituto con la del original.' },

  { id: 'molestia-entreno', t: 'Molestia durante un ejercicio', s: 'Cómo proceder y qué comunicar.', desde: '/hoy', previa: LISTO, sale: EN, nivel: 2, claves: 'dolor molestia lesion pinchazo hombro rodilla parar', pasos: [
    { t: 'Ante un dolor agudo, articular o que aumenta, detén el ejercicio. Abre las alternativas.', en: 'boton:Cambiar Press banca', haz: 'pulsa', hasta: 'boton:Me molesta' },
    { t: 'Señala que el motivo es una molestia.', en: 'boton:Me molesta', haz: 'pulsa' },
    { t: 'Describe dónde y en qué momento aparece.', en: 'campo:Dónde y en qué momento', haz: { escribe: 'Hombro derecho, al bajar' } },
    { t: 'Al elegir una alternativa, o al dejarlo por hoy, tu preparador recibe el aviso con esa descripción.', en: 'boton:Dejarlo por hoy y avisar' },
    { t: 'Notas un pinchazo en el hombro en la cuarta repetición. ¿Qué haces?', pregunta: { op: ['Termino la serie con cuidado', 'Paro, lo registro y lo comunico', 'Bajo la carga y hago más repeticiones'], bien: 1, porque: 'Parar a tiempo evita agravarlo, y tu preparador necesita saberlo para adaptar el plan.' } },
  ], criterio: 'El ardor muscular es esfuerzo. El dolor agudo o articular es motivo para parar. Si persiste, consulta a un profesional sanitario: la app no diagnostica.' },

  { id: 'maquina', t: 'Guardar los ajustes de una máquina', s: 'Asiento, agarre, posición y foto de referencia.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'asiento agarre altura respaldo configurar maquina foto ajustes', pasos: [
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'Abre los ajustes de la máquina.', en: 'boton:Ajustes y foto', haz: 'pulsa', hasta: 'campo:Asiento' },
    { t: 'Anota la posición del asiento.', en: 'campo:Asiento', haz: { escribe: 'Asiento 4' } },
    { t: 'Y el agarre.', en: 'campo:Agarre', haz: { escribe: 'Prono, índice en la marca' } },
    { t: 'Guarda la configuración.', pq: 'Se conserva en este dispositivo y aparece cada vez que abras el ejercicio.', en: 'boton:Guardar configuración', haz: 'pulsa' },
  ], criterio: 'Un punto de asiento cambia el recorrido. Repetir los ajustes es condición para comparar cargas.', error: 'Incluir a otras personas en la foto de la máquina.' },

  { id: 'gimnasio', t: 'Entrenar en otro gimnasio', s: 'Conservar por separado los ajustes de cada sala.', desde: '/hoy', previa: LISTO, sale: EN, nivel: 2, claves: 'cambiar gimnasio otro gym viaje sala', pasos: [
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'Indica en qué gimnasio estás.', en: 'campo:Gimnasio', haz: { elige: 'Segundo' } },
    { t: 'Cada gimnasio conserva sus propios ajustes de máquina. El historial de series sigue siendo común.', pq: 'Dos máquinas del mismo ejercicio pueden diferir mucho en palancas y rozamiento: 60 kg en una no son 60 kg en otra.' },
    { t: 'En la sala nueva mueves 10 kg menos en la prensa. ¿Has perdido fuerza?', pregunta: { op: ['Sí', 'No se puede saber', 'Es un error de registro'], bien: 1, porque: 'Cambia la máquina. La comparación solo es válida dentro de la misma.' } },
  ], criterio: 'Anota en el recordatorio en qué sala estás si vas a cambiar a menudo: el historial las mezcla.' },

  { id: 'indicaciones', t: 'Indicaciones técnicas', s: 'Preparación, claves, error frecuente y notas de tu preparador.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'como se hace tecnica indicaciones notas preparador', pasos: [
    { t: 'La nota de tu preparador para este ejercicio va con el objetivo.', en: 'titulo:Objetivo' },
    { t: 'Debajo, la preparación, las claves de ejecución y el error más frecuente.', en: 'titulo:Cómo hacerlo' },
    { t: 'La forma general dice una cosa y la nota de tu preparador otra. ¿Cuál sigues?', pregunta: { op: ['La general', 'La de mi preparador', 'La que me resulte cómoda'], bien: 1, porque: 'La nota está adaptada a tu caso. Si no la entiendes, pregúntale antes de cambiarla.' } },
  ], criterio: 'Elige una clave por sesión y atiende solo a esa. Corregir varias cosas a la vez no funciona.' },

  { id: 'modelo-3d', t: 'Ver la ejecución en 3D', s: 'Girar, detener y recorrer la repetición punto por punto.', desde: '/hoy', previa: LISTO, sale: [...EN, '/tecnica'], claves: 'video ejecucion 3d modelo animacion ver como', pasos: [
    { t: 'Abre la demostración.', en: 'boton:Ver ejecución', haz: 'pulsa', hasta: 'boton:Lado' },
    { t: 'Colócate de lado.', pq: 'El perfil muestra la trayectoria de la carga y el recorrido.', en: 'boton:Lado', haz: 'pulsa' },
    { t: 'De frente se aprecia la simetría.', en: 'boton:Frente', haz: 'pulsa' },
    { t: 'Con este control recorres la repetición despacio y puedes detenerte en un punto.', en: 'campo:Punto de la repetición' },
    { t: 'Cierra la demostración.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Mira el ejercicio de perfil para el recorrido y de frente para la simetría.' },

  { id: 'musculos-ejercicio', t: 'Musculatura implicada', s: 'Qué trabaja un ejercicio y qué ayuda.', desde: '/hoy', previa: LISTO, sale: [...EN, '/tecnica'], claves: 'musculo trabaja que musculo primario secundario', pasos: [
    { t: 'Abre la demostración.', en: 'boton:Ver ejecución', haz: 'pulsa', hasta: 'boton:Músculo' },
    { t: 'Activa la vista de músculo.', en: 'boton:Músculo', haz: 'pulsa' },
    { t: 'Se destaca la musculatura principal. Los músculos secundarios colaboran, pero con menor estímulo.' },
    { t: 'En press banca tus tríceps se agotan antes que el pecho. ¿Eso lo convierte en un ejercicio de tríceps?', pregunta: { op: ['Sí', 'No, pero es útil que tu preparador lo sepa'], bien: 1, porque: 'El músculo limitante cambia entre personas. Puede justificar un ajuste en la selección de ejercicios.' } },
  ] },

  { id: 'fallo-tipico', t: 'Reconocer el fallo típico', s: 'Comparar la ejecución correcta con el error más común.', desde: '/hoy', previa: LISTO, sale: [...EN, '/tecnica'], nivel: 2, claves: 'fallo error tecnica mal ejecucion corregir', pasos: [
    { t: 'Abre el fallo del ejercicio.', en: 'boton:Ver el fallo', haz: 'pulsa', hasta: 'boton:Bien hecho' },
    { t: 'Observa primero la ejecución correcta.', en: 'boton:Bien hecho', haz: 'pulsa' },
    { t: 'Y ahora el error.', en: 'boton:El fallo típico', haz: 'pulsa' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Grábate con el mismo encuadre de la demostración y compara las dos imágenes.' },

  { id: 'otros-dias', t: 'Consultar sesiones anteriores', s: 'El historial del ejercicio sin salir de la serie.', desde: '/hoy', previa: LISTO, sale: EN, claves: 'historial anterior ultima vez cuanto levante otros dias', pasos: [
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'Abre el historial del ejercicio.', en: 'boton:Otros días', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Compara series equivalentes: la primera con la primera, no con la última.', pq: 'La fatiga acumulada baja las repeticiones a lo largo de la sesión.', en: 'titulo:' },
    { t: 'Cierra y vuelve a la serie.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Fíjate en la tendencia de tres o cuatro sesiones, no en la última.' },

  { id: 'ghost', t: 'Supera tu marca, serie a serie', s: 'La serie de hoy frente a tu último o tu mejor día.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8'), serie()], sale: EN, nivel: 2, claves: 'ghost fantasma mejor dia comparar', pasos: [
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'Aquí se enfrenta tu registro anterior a la sesión de hoy.', en: ['titulo:Supera tu marca', 'titulo:Tú contra ti'] },
    { t: 'Cambia la referencia a tu mejor día.', en: 'boton:Mejor día', haz: 'pulsa' },
    { t: 'Te falta una repetición para igualarlo y ya estás en el RIR pautado. ¿La haces?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: 'Manda la pauta. Superar un registro a costa del margen previsto altera la semana.' } },
  ], criterio: 'La referencia orienta. El límite lo marca el RIR.' },

  { id: 'live-coach', t: 'El consejo para la siguiente serie', s: 'La orientación que aparece después de cada serie.', desde: '/hoy', previa: [...LISTO, ...pon('40', '8')], sale: EN, nivel: 2, claves: 'live coach consejo recomendacion siguiente serie', pasos: [
    { t: 'Vas a guardar una serie con mucho margen. Pulsa 4+ para ver los números altos.', en: 'boton:Cuatro o más: elegir cuántas', haz: 'pulsa', hasta: 'boton:Guardar con RIR 4' },
    { t: 'Ahora sí: guárdala con RIR 4.', en: 'boton:Guardar con RIR 4', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
    { t: 'La app contrasta la serie con la pauta y orienta la siguiente.', pq: 'Aplica reglas fijas a tus datos. No decide por tu preparador ni modifica la rutina.', en: 'css:.bajo .tarjeta' },
    { t: 'Sugiere subir la carga, pero hoy la técnica no es estable. ¿Qué haces?', pregunta: { op: ['Subo igualmente', 'Mantengo la carga'], bien: 1, porque: 'La app no ve tu ejecución. La carga sube solo si el gesto se mantiene.' } },
  ], criterio: 'Es una orientación calculada con lo que registras: si el RIR no es real, tampoco lo será el consejo.' },

  { id: 'camara', t: 'Contar repeticiones con la cámara', s: 'Cuándo usarla y cómo colocar el móvil.', desde: '/hoy', previa: LISTO, sale: EN, nivel: 3, claves: 'camara contar repeticiones recorrido medir', pasos: [
    { t: 'En la vista sencilla, lo menos usado está recogido. Ábrelo.', en: 'boton:Más de este ejercicio', haz: 'pulsa', opcional: true },
    { t: 'En ejercicios compatibles, la cámara cuenta repeticiones y mide el recorrido de cada una.', pq: 'El análisis se hace en tu móvil. La imagen no se guarda ni se envía.', en: 'boton:Contar con la cámara' },
    { t: 'Coloca el móvil fijo, de lado, a la altura de la cadera y con el cuerpo entero dentro del encuadre.' },
    { t: 'Cuenta 9 y tú has hecho 10 completas. ¿Qué registras?', pregunta: { op: ['9', '10'], bien: 1, porque: 'La medición es una ayuda y puede fallar con mala luz o encuadre. Corrige el número antes de guardar.' } },
  ], criterio: 'Úsala con el mismo encuadre: las medidas de recorrido solo son comparables así.' },

  { id: 'rest-pause', t: 'Rest-pause', s: 'Ejecutar y registrar las repeticiones añadidas.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], mundo: 'rp', nivel: 3, sale: EN, claves: 'rest pause restpause rp tecnica intensidad', pasos: [
    { t: 'La pauta marca rest-pause en la última serie. Aquí está el detalle.', en: 'titulo:Objetivo' },
    { t: 'Procedimiento: serie hasta el RIR indicado, pausa de unos 20 segundos y repeticiones adicionales con la misma carga.' },
    { t: 'Registra primero la serie principal: 8 repeticiones a RIR 0.', en: 'boton:Guardar con RIR 0', haz: 'pulsa', hasta: 'titulo:Rest-pause' },
    { t: 'La app pide a continuación las repeticiones añadidas tras la pausa. Escribe 4.', en: 'campo:Repeticiones de más', haz: { escribe: '4' } },
    { t: 'Guárdalas. En la tabla se verán como «8 + 4».', en: 'boton:Guardar 4 más', haz: 'pulsa' },
  ], criterio: 'La carga no cambia y la pausa es siempre la misma. Si alargas la pausa, el resultado no es comparable.', error: 'Sumar las repeticiones añadidas a las de la serie principal.' },

  { id: 'myo-reps', t: 'Myo-reps', s: 'Serie de activación y tandas cortas.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], mundo: 'myo', nivel: 3, sale: EN, claves: 'myo reps myoreps tandas tecnica intensidad', pasos: [
    { t: 'La última serie lleva myo-reps.', en: 'titulo:Objetivo' },
    { t: 'La serie principal activa la musculatura. Las tandas siguientes, de 3 a 5 repeticiones con pausas mínimas, prolongan el trabajo efectivo.' },
    { t: 'Registra la serie de activación.', en: 'boton:Guardar con RIR 0', haz: 'pulsa', hasta: 'titulo:Myo-reps' },
    { t: 'Haces dos tandas: 4 y 3. ¿Cuántas repeticiones añadidas registras?', pregunta: { op: ['4', '7', '15'], bien: 1, porque: 'La suma de las tandas, sin contar la serie principal.' } },
    { t: 'Escribe 7.', en: 'campo:Repeticiones de más', haz: { escribe: '7' } },
    { t: 'Guárdalas.', en: 'boton:Guardar 7 más', haz: 'pulsa' },
  ], criterio: 'Termina cuando una tanda pierda repeticiones respecto a la anterior.' },

  { id: 'drop-set', t: 'Drop set', s: 'Reducir la carga y continuar sin descanso.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], mundo: 'drop', nivel: 3, sale: EN, claves: 'drop set dropset descendente bajar peso', pasos: [
    { t: 'La última serie se prolonga con una bajada de carga.', en: 'titulo:Objetivo' },
    { t: 'Registra la serie principal con su carga completa.', en: 'boton:Guardar con RIR 0', haz: 'pulsa', hasta: 'titulo:Drop set' },
    { t: 'La pauta pide bajar entre un 20 y un 25 %. Has trabajado con 60 kg. ¿Con cuánto sigues?', pregunta: { op: ['Unos 55 kg', 'Unos 47 kg', 'Unos 30 kg'], bien: 1, porque: 'Entre 45 y 48 kg. El salto más cercano de tu máquina es válido.' } },
    { t: 'Has sacado 6 con la carga reducida. Escríbelas.', en: 'campo:Repeticiones de más', haz: { escribe: '6' } },
    { t: 'Guárdalas.', en: 'boton:Guardar 6 más', haz: 'pulsa' },
  ], criterio: 'Prepara la segunda carga antes de empezar: el cambio debe ser inmediato.' },

  { id: 'parciales', t: 'Repeticiones parciales', s: 'Prolongar la serie en la zona de estiramiento.', desde: '/hoy', previa: [...LISTO, ...pon('60', '8')], mundo: 'parciales', nivel: 3, sale: EN, claves: 'parciales media repeticion estiramiento', pasos: [
    { t: 'Aquí se añaden parciales al final.', en: 'titulo:Objetivo' },
    { t: 'Registra primero las completas.', en: 'boton:Guardar con RIR 0', haz: 'pulsa', hasta: 'titulo:Parciales' },
    { t: 'Las parciales se hacen en la parte del recorrido en la que el músculo está estirado y se registran aparte. Escribe 5.', en: 'campo:Repeticiones de más', haz: { escribe: '5' } },
    { t: 'Guárdalas.', en: 'boton:Guardar 5 más', haz: 'pulsa' },
  ], criterio: 'Solo proceden cuando ya no sale una completa y la posición es segura.', error: 'Hacer parciales desde el principio y registrarlas como completas.' },

  { id: 'amrap', t: 'Series AMRAP', s: 'Todas las repeticiones posibles con técnica correcta.', desde: '/hoy', previa: LISTO, mundo: 'amrap', nivel: 3, sale: EN, claves: 'amrap maximas repeticiones todas las posibles', pasos: [
    { t: 'AMRAP significa «tantas repeticiones como sea posible». La última serie está marcada así.', en: 'titulo:Objetivo' },
    { t: 'Sirve para medir: indica cuánto da de sí la carga ese día y orienta el siguiente ajuste.' },
    { t: 'La repetición 11 sale con un rebote claro. ¿Cuántas registras?', pregunta: { op: ['10', '11'], bien: 0, porque: 'El límite es la última con técnica correcta.' } },
  ], criterio: 'Detén la serie cuando se rompa la técnica, no cuando sea imposible mover la carga. En ejercicios con barra, usa seguros o supervisión.' },

  { id: 'lastre', t: 'Ejercicios con lastre', s: 'Registrar solo el peso añadido.', desde: '/hoy', previa: LISTO, mundo: 'lastre', nivel: 2, sale: EN, claves: 'lastre dominadas fondos peso corporal cinturon', pasos: [
    { t: 'En ejercicios de peso corporal el campo indica lastre.', en: 'campo:Lastre' },
    { t: 'Haces dominadas con un disco de 10 kg y pesas 80. ¿Qué registras?', pregunta: { op: ['10', '80', '90'], bien: 0, porque: 'Solo el peso añadido. Sin lastre, el valor es 0.' } },
    { t: 'Registra 10 kg de lastre.', en: 'campo:Lastre', haz: { escribe: '10' } },
    { t: 'Completa las repeticiones.', en: 'campo:Repeticiones', haz: { escribe: '6' } },
    { t: 'Guarda con RIR 1.', en: 'boton:Guardar con RIR 1', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
  ], criterio: 'Si tu peso corporal cambia, el mismo lastre no supone el mismo esfuerzo. Tu preparador lo tiene en cuenta.' },

  { id: 'asistida', t: 'Ejercicios asistidos', s: 'Registrar la ayuda, no la carga.', desde: '/hoy', previa: LISTO, mundo: 'asistida', nivel: 2, sale: EN, claves: 'asistido dominadas asistidas maquina ayuda', pasos: [
    { t: 'En máquinas asistidas el campo recoge los kilos de ayuda.', en: 'campo:Kilos de ayuda' },
    { t: 'Aquí progresar es reducir la ayuda. La semana pasada usaste 30 kg de asistencia. ¿Cuál es una mejora?', pregunta: { op: ['35 kg de ayuda con las mismas repeticiones', '25 kg de ayuda con las mismas repeticiones'], bien: 1, porque: 'Menos ayuda significa que levantas más de tu propio peso.' } },
    { t: 'Registra 25.', en: 'campo:Kilos de ayuda', haz: { escribe: '25' } },
  ], error: 'Interpretar una cifra mayor como progreso.' },

  { id: 'unilateral', t: 'Ejercicios unilaterales', s: 'Un lado cada vez, un solo registro.', desde: '/hoy', previa: LISTO, mundo: 'unilateral', nivel: 2, sale: EN, claves: 'una mano un brazo unilateral lado pierna', pasos: [
    { t: 'La carga es la de un lado.', en: 'campo:Kilos', haz: { escribe: '20' } },
    { t: 'Con el brazo izquierdo haces 10 y con el derecho habrías llegado a 12. ¿Qué haces con el derecho?', pregunta: { op: ['Llego a 12', 'Paro en 10'], bien: 1, porque: 'El lado más débil marca la serie. Así no se amplía la diferencia.' } },
    { t: 'Registra 10.', en: 'campo:Repeticiones', haz: { escribe: '10' } },
    { t: 'El RIR es el del lado que limita. Guarda con RIR 1.', en: 'boton:Guardar con RIR 1', haz: 'pulsa', hasta: 'boton:Editar serie 1' },
  ], criterio: 'Empieza siempre por el lado más débil.' },

  { id: 'descarga', t: 'Semana de descarga', s: 'Qué cambia y por qué conviene respetarla.', desde: '/entreno', mundo: 'descarga', nivel: 2, sale: ['/entreno'], claves: 'descarga deload recuperar semana suave', pasos: [
    { t: 'Esta práctica te sitúa en la semana de descarga. Despliega las semanas del bloque.', en: 'boton:Las semanas del bloque', haz: 'pulsa', opcional: true },
    { t: 'Hay menos series y el RIR es más alto. La carga puede ser similar.', en: 'titulo:Semana 6 de 6' },
    { t: 'La semana pide 2 series y una nota antigua de tu preparador dice «TOP + 2 BACK-OFF». ¿Cuántas haces?', pregunta: { op: ['Tres, lo de la nota', 'Dos, lo de la semana'], bien: 1, porque: 'Manda la pauta de la semana. La app te lo avisa, y a tu preparador también, para que revise la nota.' } },
    { t: 'Te sientes muy bien a mitad de la descarga. ¿Qué haces?', pregunta: { op: ['Probar un máximo', 'Mantener lo previsto', 'Añadir las series que faltan'], bien: 1, porque: 'Encontrarse bien es el efecto buscado. Gastarlo ahora anula su propósito.' } },
  ], criterio: 'Una semana de descarga no hace perder masa ni fuerza. Permite empezar el siguiente bloque recuperado.' },

  { id: 'terminar', t: 'Cerrar la sesión', s: 'Finalizar, valorar el esfuerzo y leer el resumen.', desde: '/hoy', previa: [...LISTO, ...pon('72.5', '8'), serie('1')], sale: EN, claves: 'terminar acabar finalizar resumen sesion', pasos: [
    { t: 'Cierra el entrenamiento.', en: 'boton:Terminar entreno', haz: 'pulsa', hasta: 'boton:8' },
    { t: 'El encabezado indica las series pendientes, si las hay.', en: 'titulo:Te faltan' },
    { t: 'Valora la sesión con un 8. Es opcional y se puede cambiar.', en: 'boton:8', haz: 'pulsa' },
    { t: 'Abre «Cómo te ha ido» para compararte con la última vez.', en: 'boton:Cómo te ha ido', haz: 'pulsa', opcional: true },
    { t: 'Con series sin hacer se guarda como sesión parcial. ¿Hay que recuperarlas otro día?', pregunta: { op: ['Sí, sumándolas a la siguiente', 'No, salvo que lo diga tu preparador'], bien: 1, porque: 'Queda registrado cuántas hiciste y tu preparador decide con eso. Si la abriste sin querer y la cierras sin ninguna serie, no cuenta: puedes empezarla otra vez.' } },
    { t: 'Haces hoy la sesión de mañana. ¿Qué cambia si dices que cuenta por esa?', pregunta: { op: ['Mañana queda libre', 'Cambia también la dieta'], bien: 0, porque: 'Se mueve el entreno y nada más. El menú solo lo cambia tu preparador.' } },
    { t: 'Cierra la sesión.', en: 'boton:Terminar', haz: 'pulsa' },
  ], criterio: 'Valora la sesión completa: 5 es moderada, 7 dura con margen, 9 casi máxima.', error: 'Dejar la sesión abierta. Sin cerrar, tu preparador no la ve terminada.' },

  { id: 'retomar', t: 'Recuperar una sesión interrumpida', s: 'Continuar donde la dejaste.', desde: '/hoy', mundo: 'a-medias', sale: ['/hoy', '/entreno'], claves: 'recuperar sesion retomar seguir continuar cerre la app', pasos: [
    { t: 'Hay una sesión sin cerrar. Continúala.', pq: 'Cada serie se guarda en el momento de registrarla, aunque no haya conexión.', en: ['boton:Seguir', 'boton:Continuar', 'boton:Retomar', 'enlace:Seguir'], haz: 'pulsa', hasta: 'boton:Editar serie 2' },
    { t: 'Las dos series registradas siguen ahí.', en: 'boton:Editar serie 2' },
  ], criterio: 'Si vuelves mucho después, haz una aproximación antes de continuar: ya no estás en temperatura.' },

  { id: 'sesiones-pasadas', t: 'Revisar y corregir una sesión pasada', s: 'Localizarla en el historial y enmendar un dato.', desde: '/progreso/historial', nivel: 2, sale: ['/progreso/historial'], claves: 'historial sesion pasada corregir otro dia anterior', pasos: [
    { t: 'Abre la sesión más reciente.', en: 'css:main .lista button, main article button, main li button', haz: 'pulsa' },
    { t: 'Aquí están sus series. Para enmendar un dato, entra a corregir.', en: ['enlace:Corregir esta sesión', 'boton:Corregir esta sesión'], haz: 'pulsa', hasta: 'boton:Editar serie 1' },
    { t: 'La sesión se abre igual que el día que la hiciste. Edita la serie que corresponda.', en: 'boton:Editar serie 1' },
  ], criterio: 'Corrige errores de registro, no resultados que no te gustan.' },

  { id: 'constancia', t: 'Leer el historial de sesiones', s: 'Constancia, series completadas y esfuerzo por sesión.', desde: '/progreso/historial', sale: ['/progreso/historial'], claves: 'constancia historial calendario entrenos hechos', pasos: [
    { t: 'La constancia resume las sesiones hechas frente a las previstas.', en: 'titulo:Tu constancia' },
    { t: 'Cambia a tabla para leer las cifras exactas.', en: 'boton:Ver tabla', haz: 'pulsa' },
    { t: 'Dos personas: una completa 3 de 3 sesiones durante doce semanas, otra 5 de 5 durante cuatro y ninguna después. ¿Quién progresa más?', pregunta: { op: ['La primera', 'La segunda'], bien: 0, porque: 'La continuidad pesa más que un periodo intenso aislado.' } },
  ] },
] }

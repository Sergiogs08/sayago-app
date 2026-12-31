import type { Curso } from '../tipos.ts'

export const DIARIO: Curso = { id: 'diario', t: 'Seguimiento diario', s: 'Registrar recuperación, sensaciones y hábitos con criterio.', rol: 'atleta', lecciones: [
  { id: 'dia-completo', t: 'El registro del día', s: 'Completar todos los datos desde una pantalla.', desde: '/dia', sale: ['/dia'], claves: 'dia diario registro completo anotar', pasos: [
    { t: 'La tira superior muestra los últimos días y cuántos datos tiene cada uno.', en: 'css:main nav, .tira, main a[href*="/dia/"]' },
    { t: 'Registra el agua.', en: 'boton:+ 250 ml', haz: 'pulsa' },
    { t: 'El peso.', en: 'campo:Peso en kilos', haz: { escribe: '81.2' } },
    { t: 'Guárdalo.', en: 'boton:Guardar', haz: 'pulsa' },
    { t: 'Los pasos.', en: 'campo:Pasos', haz: { escribe: '8400' } },
    { t: 'Y el sueño.', en: 'campo:Sueño', haz: { escribe: '7' } },
  ], criterio: 'Dos momentos bastan: por la mañana peso y sueño; por la noche, el resto.' },

  { id: 'dia-anterior', t: 'Completar un día anterior', s: 'Añadir un dato olvidado en su fecha.', desde: '/dia', sale: ['/dia'], claves: 'ayer olvidado dia anterior completar corregir', pasos: [
    { t: 'Abre un día anterior. La cifra indica cuántos de sus once datos están anotados.', en: ['enlace:, 2 de 11', 'enlace:, 3 de 11', 'css:main a[href*="/dia/"]'], haz: 'pulsa' },
    { t: 'Lo que registres aquí se guarda en ese día.', en: 'css:main h1' },
    { t: 'No recuerdas los pasos de hace cinco días. ¿Qué haces?', pregunta: { op: ['Pongo la media', 'Lo dejo vacío'], bien: 1, porque: 'Un vacío se interpreta como «sin dato». Una cifra inventada se analiza como si fuera real.' } },
  ] },

  { id: 'sensaciones', t: 'Escalas de sensaciones', s: 'Energía, hambre, estrés y digestión.', desde: '/dia', sale: ['/dia'], claves: 'energia hambre estres sensaciones escala digestion', pasos: [
    { t: 'Cada escala va de menos a más. Valora la energía.', en: 'campo:Energía', haz: { escribe: '4' } },
    { t: 'El hambre.', en: 'campo:Hambre', haz: { escribe: '2' } },
    { t: 'Y el estrés.', pq: 'El estrés sostenido reduce la recuperación. Es uno de los motivos por los que se ajusta el volumen.', en: 'campo:Estrés', haz: { escribe: '3' } },
  ], criterio: 'Valora respecto a tu normalidad, no respecto a un ideal. Lo útil es ver cuándo te alejas de ella.' },

  { id: 'sueno', t: 'Sueño: cantidad y calidad', s: 'Por qué se registran por separado.', desde: '/dia', sale: ['/dia'], claves: 'dormir sueño calidad horas descanso', pasos: [
    { t: 'Primero las horas.', en: 'campo:Sueño', haz: { escribe: '8' } },
    { t: 'Después la calidad.', en: 'campo:Calidad del sueño', haz: { escribe: '2' } },
    { t: 'Ocho horas con varios despertares y energía baja. ¿Qué indica?', pregunta: { op: ['Que hay que dormir más', 'Que el problema es la calidad, no la cantidad', 'Que hay que entrenar más'], bien: 1, porque: 'Se actúa sobre horarios, cafeína y pantallas antes que sobre las horas.' } },
    { t: 'Escribes 24 en vez de 7,4. ¿Qué hace la app?', pregunta: { op: ['Lo borra', 'Lo guarda y te pregunta si es correcto'], bien: 1, porque: 'Tu dato no se toca, pero no decide ninguna conclusión hasta que lo confirmes o lo corrijas.' } },
  ], criterio: 'Dos noches malas no cambian un plan. Dos semanas, sí.' },

  { id: 'cardio', t: 'Registrar cardio', s: 'Qué se anota y qué margen de error tiene.', desde: '/dia', sale: ['/dia'], claves: 'cardio correr bici calorias quemadas', pasos: [
    { t: 'Introduce las calorías que indica tu dispositivo.', en: 'campo:Cardio', haz: { escribe: '250' } },
    { t: 'El reloj marca 400 kcal. ¿Puedes comer 400 kcal más?', pregunta: { op: ['Sí', 'No: es una estimación y el plan ya lo contempla'], bien: 1, porque: 'Los relojes pueden desviarse mucho. El ajuste lo hace tu preparador con la evolución del peso.' } },
  ], criterio: 'Sirve para comparar tus semanas entre sí, no como cifra exacta.' },

  { id: 'molestia', t: 'Registrar una molestia', s: 'Describirla de forma que sea útil.', desde: '/dia', sale: ['/dia'], claves: 'dolor molestia lesion avisar', pasos: [
    { t: 'Indica que hay una molestia.', en: ['boton:Sí', 'campo:Sí'], haz: 'pulsa' },
    { t: '¿Qué descripción es más útil?', pregunta: { op: ['Me duele el hombro', 'Pinchazo delante del hombro derecho al bajar en press banca, desde el lunes'], bien: 1, porque: 'Localiza zona, movimiento, momento y duración. Con eso se puede decidir.' } },
  ], criterio: 'Dolor fuerte, hormigueo, pérdida de fuerza o que no cede en días: consulta a un profesional sanitario.' },

  { id: 'adherencia-dia', t: 'Valorar la dieta del día', s: 'Cuándo es sí, a medias o no.', desde: '/dia', sale: ['/dia'], claves: 'dieta cumplida a medias adherencia', pasos: [
    { t: 'Selecciona «A medias».', en: ['boton:A medias', 'campo:A medias'], haz: 'pulsa' },
    { t: 'Has cumplido todo menos la merienda, que cambiaste por un bollo. ¿Qué respondes?', pregunta: { op: ['Sí', 'A medias', 'No'], bien: 1, porque: 'Se ha seguido la mayor parte con una desviación clara.' } },
  ] },

  { id: 'nota-dia', t: 'La nota del día', s: 'Dar contexto a un dato fuera de lo común.', desde: '/dia', sale: ['/dia'], claves: 'nota comentario dia contexto', pasos: [
    { t: 'Añade el contexto en una frase.', en: 'css:main textarea', haz: { escribe: 'Viaje de trabajo, cinco horas de coche' } },
    { t: 'Quien revise la semana entenderá por qué bajaron pasos y energía sin tener que preguntarte.' },
  ], criterio: 'Anota lo excepcional: turnos, viajes, enfermedad, ciclo menstrual si influye, cambios de medicación.' },
] }

export const PROGRESO: Curso = { id: 'progreso', t: 'Progreso', s: 'Interpretar tendencias sin sacar conclusiones precipitadas.', rol: 'atleta', lecciones: [
  { id: 'resumen-progreso', t: 'El resumen de progreso', s: 'Cuatro frases: cuerpo, rendimiento, adherencia y recuperación.', desde: '/seguimiento', sale: ['/seguimiento'], claves: 'progreso resumen evolucion pilares adherencia recuperacion rendimiento', pasos: [
    { t: 'Cada pilar enseña su cifra principal, la conclusión en una frase y cómo ha ido semana a semana.', en: 'enlace:Evolución física' },
    { t: 'Un punto naranja señala lo que conviene mirar. Abre la adherencia.', en: 'enlace:Adherencia', haz: 'pulsa', hasta: 'seccion:Cómo se calcula' },
    { t: 'La cifra grande es de la última semana completa.', pq: 'La de ahora va en discontinuo: un martes nadie ha hecho aún los entrenos del viernes.', en: 'seccion:Semana a semana' },
    { t: 'Es martes y llevas 1 de 4 entrenos. ¿Has bajado la adherencia?', pregunta: { op: ['Sí, un 75 %', 'No se sabe hasta que acabe la semana'], bien: 1, porque: 'Una semana empezada no se compara con una entera.' } },
    { t: 'Has ido a tus 4 entrenos y has hecho 4 de 12 series. ¿Has cumplido el plan?', pregunta: { op: ['Sí, he ido a todos', 'He ido a todos, pero me faltan series'], bien: 1, porque: 'Ir y completar son dos cuentas. Las sesiones que tu preparador adapta se miden con lo que pedían ese día.' } },
  ], criterio: 'Empieza por la frase. Baja al detalle solo si algo no te cuadra.' },

  { id: 'recuperacion', t: 'Tu recuperación', s: 'Sueño y energía, sin sacar de más.', desde: '/seguimiento/recuperacion', sale: ['/seguimiento'], claves: 'recuperacion sueno dormir energia estres cansado descanso', pasos: [
    { t: 'Compara tus dos últimas semanas con las cuatro anteriores.', en: 'css:main h1' },
    { t: 'Semana a semana se ve si es algo puntual o si dura.', en: 'seccion:Semana a semana' },
    { t: 'Has dormido mal dos noches. ¿Qué haces?', pregunta: { op: ['Bajar yo las series', 'Anotarlo y, si sigue, decírselo a mi preparador'], bien: 1, porque: 'Dos noches no son una tendencia. Los cambios del plan los decide tu preparador.' } },
  ], criterio: 'Son sensaciones anotadas, no un diagnóstico. Con dolor o un cansancio que no se va, consulta a un profesional sanitario.' },

  { id: 'analisis-completo', t: 'El análisis completo', s: 'Todas las curvas y qué fue cada semana.', desde: '/seguimiento', sale: ['/seguimiento'], nivel: 2, claves: 'analisis completo tendencias curvas semanas descarga vacaciones cero hueco', pasos: [
    { t: 'Abre el análisis.', en: 'enlace:Ver análisis completo', haz: 'pulsa', hasta: 'boton:4' },
    { t: 'Reduce el periodo a 4 semanas.', en: 'boton:4', haz: 'pulsa' },
    { t: 'Y amplíalo a 12.', pq: 'Un periodo corto refleja el momento; uno largo, la dirección. Hay que mirar los dos.', en: 'boton:12', haz: 'pulsa' },
    { t: 'En 4 semanas la fuerza baja un 1 % y en 12 sube un 9 %. ¿Qué concluyes?', pregunta: { op: ['Estoy perdiendo fuerza', 'Avanzo, con una fase puntual de fatiga'], bien: 1, porque: 'La tendencia larga es positiva. Una caída pequeña al final de un bloque es habitual.' } },
  ], criterio: 'No tomes decisiones con menos de tres semanas de datos.' },

  { id: 'fuerza-ejercicio', t: 'Evolución de un ejercicio', s: 'Leer la gráfica y cambiar de ejercicio.', desde: '/progreso/fuerza', sale: ['/progreso'], claves: 'fuerza grafica ejercicio evolucion', pasos: [
    { t: 'Recorre los registros para ver cada sesión.', en: 'campo:Registros de' },
    { t: 'Cambia de ejercicio.', en: 'boton:Cambiar ejercicio', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Aparecen los ejercicios de tu historial, y puedes buscarlos por nombre.', en: 'titulo:' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Compara solo registros del mismo ejercicio, con la misma técnica y máquina.' },

  { id: 'uno-rm', t: 'Fuerza estimada', s: 'Cómo comparar series con repeticiones distintas.', desde: '/progreso/fuerza', sale: ['/progreso'], nivel: 2, claves: '1rm estimado maximo repeticion fuerza calculo', pasos: [
    { t: 'La gráfica convierte cada serie en una fuerza estimada, para poder comparar 80 kg × 6 con 75 kg × 9.', en: 'css:main h1' },
    { t: 'Es una estimación: pierde precisión en series largas y si la serie quedó lejos del fallo.' },
    { t: 'Tu estimación es de 100 kg. ¿Puedes intentar 100 hoy?', pregunta: { op: ['Sí', 'No: es una referencia de cálculo'], bien: 1, porque: 'Un máximo exige preparación específica, supervisión y que esté en el plan.' } },
  ], criterio: 'Sirve para ver la dirección, no para elegir la carga de un intento.' },

  { id: 'records', t: 'Récords personales', s: 'Qué se considera un récord y dónde consultarlo.', desde: '/progreso/fuerza', sale: ['/progreso'], claves: 'record marca pr mejor', pasos: [
    { t: 'Tus mejores marcas del ejercicio.', en: 'titulo:Tus mejores marcas' },
    { t: 'Puedes generar una imagen para compartir.', en: 'boton:Compartir el récord', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'No se publica nada: la imagen se guarda en tu móvil y tú decides.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Un récord con menos recorrido no es un récord.' },

  { id: 'todos-ejercicios', t: 'Comparar todos los ejercicios', s: 'Ver cuáles avanzan y cuáles no.', desde: '/progreso/fuerza', sale: ['/progreso'], claves: 'ejercicios lista porcentaje estancado', pasos: [
    { t: 'La lista ordena tus ejercicios por cambio relativo.', en: 'titulo:Todos tus ejercicios' },
    { t: 'Despliega el resto.', en: 'boton:Ver los', haz: 'pulsa' },
    { t: 'El press banca lleva tres semanas igual y el resto avanza. ¿Qué haces?', pregunta: { op: ['Cambio el ejercicio', 'Lo comento en la revisión', 'Añado series'], bien: 1, porque: 'Puede ser fatiga, técnica o reparto del volumen. Tu preparador ve el conjunto.' } },
  ] },

  { id: 'comparar-bloques', t: 'Comparar bloques', s: 'Un ciclo de entrenamiento frente a otro.', desde: '/progreso/fuerza', sale: ['/progreso'], nivel: 3, claves: 'bloque comparar plan mesociclo anterior', pasos: [
    { t: 'Abre la comparación.', en: ['css:details:has(.vs) summary', 'toca:Comparar bloques'], haz: 'pulsa' },
    { t: 'Compara por ventanas de 6 semanas.', en: 'boton:6 sem.', haz: 'pulsa' },
    { t: 'Si los dos bloques tenían objetivos distintos, la cifra final no los hace comparables.', en: 'boton:Planes' },
  ] },

  { id: 'comparar-periodos', t: 'Comparar dos periodos', s: 'Entrenamiento, dieta y recuperación en paralelo.', desde: '/progreso/comparar', sale: ['/progreso'], nivel: 2, claves: 'comparar periodo semanas antes despues', pasos: [
    { t: 'Si has cambiado de bloque, de entrada se comparan los dos últimos. La frase resume lo que ha cambiado.', en: 'css:.panel-frase' },
    { t: 'Elige ventanas de 4 semanas.', en: 'boton:4 semanas', haz: 'pulsa' },
    { t: 'Las dos columnas tienen la misma duración y no se solapan.', en: 'titulo:Comparar periodos' },
    { t: 'Ejercicio a ejercicio: a la derecha de la raya sube, a la izquierda baja.', en: 'titulo:Ejercicio a ejercicio' },
    { t: 'En el segundo periodo duermes más y progresas más. ¿Queda demostrado que es por el sueño?', pregunta: { op: ['Sí', 'No: coinciden, pero pudo cambiar algo más'], bien: 1, porque: 'Dos cosas que ocurren a la vez no tienen por qué ser causa y efecto. Es una hipótesis para probar.' } },
  ] },

  { id: 'peso-tendencia', t: 'La tendencia del peso', s: 'Distinguir la señal de la oscilación diaria.', desde: '/progreso/peso', sale: ['/progreso'], claves: 'peso tendencia media semanal grafica', pasos: [
    { t: 'La línea recoge la media; los puntos, cada pesada.', en: 'campo:Registros de peso' },
    { t: 'Consulta las medias semanales en tabla.', en: 'boton:Ver tabla', haz: 'pulsa' },
    { t: 'Medias de 81,9, 81,6 y 81,2 kg, con un pico de 82,4 ayer. ¿Cómo va?', pregunta: { op: ['Ha dejado de bajar', 'Baja de forma constante'], bien: 1, porque: 'La media desciende cada semana. El pico es una oscilación.' } },
  ], criterio: 'Compara medias semanales con al menos tres pesadas cada una.' },

  { id: 'volumen-musculos', t: 'Volumen por músculo', s: 'Series de la semana frente al rango previsto.', desde: '/cuerpo', sale: ['/cuerpo'], nivel: 2, claves: 'musculos volumen series semana cuerpo', pasos: [
    { t: 'Cada músculo muestra series hechas y el rango objetivo, por ejemplo 4–10.', en: 'enlace:Pectoral superior' },
    { t: 'Abre el dorsal.', en: 'enlace:Dorsal ancho', haz: 'pulsa' },
    { t: 'Aquí se ve qué ejercicios lo trabajan y su evolución.', en: 'css:main h1' },
    { t: 'Es martes y el dorsal lleva 0 de 9. ¿Es un problema?', pregunta: { op: ['Sí', 'No: la semana acaba de empezar'], bien: 1, porque: 'El recuento es semanal. Se valora al cerrar la semana.' } },
  ], criterio: 'Más series no equivale a más resultado: por encima del rango aumenta la fatiga.', error: 'Añadir ejercicios por tu cuenta para completar un músculo.' },

  { id: 'tomar-medidas', t: 'Tomar medidas corporales', s: 'Protocolo para que dos controles sean comparables.', desde: '/medidas/nueva', sale: ['/medidas'], claves: 'medidas perimetro cinta metrica cintura', pasos: [
    { t: 'El recorrido es paso a paso. Cuello, en centímetros.', en: 'campo:Cuello', haz: { escribe: '38.5' } },
    { t: 'Continúa.', en: ['boton:Siguiente', 'boton:Saltar'], haz: 'pulsa' },
    { t: 'También puedes verlas todas en una lista.', en: 'boton:Ver todas juntas', haz: 'pulsa' },
    { t: '¿Cuándo se mide la cintura?', pregunta: { op: ['Al soltar el aire, sin meter la tripa', 'Con el abdomen contraído', 'Después de comer'], bien: 0, porque: 'Es la posición más repetible. La cinta queda horizontal y ajustada, sin comprimir.' } },
  ], criterio: 'Misma hora, misma cinta, mismo punto y antes de entrenar.' },

  { id: 'leer-medidas', t: 'Interpretar las medidas', s: 'Cambios reales y margen de error.', desde: '/medidas', sale: ['/medidas'], claves: 'medidas evolucion cintura brazo cambio', pasos: [
    { t: 'Selecciona el pecho.', en: 'boton:Pecho', haz: 'pulsa' },
    { t: 'La gráfica muestra cada control y el cambio desde el inicio.', en: 'titulo:Pecho' },
    { t: 'El brazo pasa de 36,5 a 36,7 cm en dos semanas. ¿Ha crecido?', pregunta: { op: ['Sí', 'No se puede afirmar'], bien: 1, porque: '2 mm entran en el margen de error de la cinta. Se necesitan varios controles en la misma dirección.' } },
  ], criterio: 'Combina cintura, peso y fuerza. Ninguna medida aislada describe el cambio.' },

  { id: 'fotos-progreso', t: 'Fotos de seguimiento', s: 'Hacerlas comparables y saber quién las ve.', desde: '/medidas/nueva', previa: [{ t: '', en: 'boton:Ver todas juntas', haz: 'pulsa' }], sale: ['/medidas'], claves: 'fotos progreso frente lado espalda', pasos: [
    { t: 'En el mismo control se añaden las fotos de frente, de lado y de espaldas.', pq: 'Solo las ves tú y tu preparador.', en: 'css:main input[type=file], main label:has(input[type=file])' },
    { t: '¿Qué par de fotos es comparable?', pregunta: { op: ['Una recién entrenado y otra en reposo', 'Las dos por la mañana, con la misma luz y distancia'], bien: 1, porque: 'La luz lateral y la congestión cambian más la imagen que un mes de trabajo.' } },
  ], criterio: 'Móvil fijo a la altura del ombligo, a dos metros, y siempre en el mismo sitio.' },
] }

import type { Curso, Paso } from '../tipos.ts'

const APUNTA: Paso = { t: 'Abrir el registro.', en: 'boton:Apuntar comida', haz: 'pulsa', hasta: 'campo:Buscar alimento' }
const EN = ['/dieta']

export const NUTRICION: Curso = { id: 'nutricion', t: 'Nutrición', s: 'Seguir la dieta, registrar lo real y hacer cambios equivalentes.', rol: 'atleta', lecciones: [
  { id: 'leer-dieta', t: 'Interpretar la dieta del día', s: 'Comidas, cantidades y objetivos.', desde: '/dieta', sale: EN, claves: 'dieta menu dia comidas que como calorias', pasos: [
    { t: 'Arriba, la comida que toca a esta hora, con sus alimentos y sus cantidades.', en: 'css:.se-come' },
    { t: 'Debajo, el resto del día. Toca una comida para ver lo que lleva.', en: 'titulo:El resto del día' },
    { t: 'Las calorías y los macros del día están aquí.', en: ['boton:Calorías y macros', 'css:.macros'] },
    { t: 'Salvo que tu preparador indique otra cosa, ¿las cantidades de arroz o pasta se pesan en crudo o cocinadas?', pregunta: { op: ['Da igual', 'Hay que comprobar cómo está escrito el alimento'], bien: 1, porque: 'Al cocinar, el arroz absorbe agua y pesa más con las mismas calorías. Si la dieta no lo aclara, pregúntalo.' } },
  ], criterio: 'Prioriza la proteína y el total del día. Un desajuste pequeño en una comida se compensa en la siguiente.' },

  { id: 'marcar-comida', t: 'Registrar una comida prevista', s: 'Confirmar que la has hecho como estaba indicada.', desde: '/dieta', sale: EN, claves: 'marcar comida hecha cumplir', pasos: [
    { t: 'Confirma la comida que toca.', en: 'boton:Ya la he comido', haz: 'pulsa' },
    { t: 'La cuenta del día se actualiza.', en: ['css:.heroe-pie', 'css:main h1'] },
    { t: 'Las demás se marcan aquí. Si te equivocas, pulsa «Deshacer» en el aviso o vuelve a tocar la casilla.', en: 'css:.resto-dia .casilla' },
  ], criterio: 'Regístralo al terminar de comer. Reconstruir el día por la noche deja olvidos.' },

  { id: 'dieta-semana', t: 'La semana completa', s: 'Por qué cambian las calorías de un día a otro.', desde: '/dieta', sale: EN, claves: 'semana dieta dias entreno descanso ciclado calorias', pasos: [
    { t: 'Abre la vista semanal.', en: 'enlace:Semana', haz: 'pulsa' },
    { t: 'Cada día indica su sesión y su energía.', en: ['enlace:Miércoles', 'enlace:Lunes'] },
    { t: 'Abre un día de descanso.', en: ['enlace:LunesDescanso', 'enlace:Descanso', 'enlace:Lunes'], haz: 'pulsa' },
    { t: 'Un día tiene menos calorías que los demás. ¿Conviene igualarlo por tu cuenta?', pregunta: { op: ['Sí, es un error', 'No: el reparto forma parte del plan'], bien: 1, porque: 'La media semanal está calculada con ese reparto. Si te cuesta seguirlo, dilo y se redistribuye.' } },
  ], criterio: 'Lo que determina el resultado es el conjunto de la semana.' },

  { id: 'compra', t: 'La lista de la compra', s: 'Calcular cantidades para varios días.', desde: '/dieta', sale: EN, claves: 'compra supermercado lista ingredientes', pasos: [
    { t: 'Abre la compra.', en: 'enlace:Compra', haz: 'pulsa' },
    { t: 'Elige para qué días. Sale con la semana del menú, la misma que ves en Semana. Prueba con los próximos siete días.', en: 'boton:Próximos 7 días', haz: 'pulsa' },
    { t: 'Aquí apuntas lo que ya tienes en casa y se descuenta. Ábrelo.', en: 'boton:Apuntar lo que ya tengo', haz: 'pulsa' },
    { t: 'Cierra para volver a la lista.', en: 'boton:Listo', haz: 'pulsa' },
    { t: 'Tacha lo que vayas metiendo en la bolsa.', en: 'boton:Patata', haz: 'pulsa' },
    { t: 'Las cantidades suman todas las comidas del periodo.', en: 'titulo:Carne, pescado' },
  ], criterio: 'Compra el fresco para 3 días y la despensa para dos semanas.' },

  { id: 'buscar-alimento', t: 'Buscar y registrar un alimento', s: 'Añadir algo que no estaba previsto.', desde: '/dieta', previa: [APUNTA], sale: EN, claves: 'buscar alimento anadir apuntar extra', pasos: [
    { t: 'Escribe el nombre.', en: 'campo:Buscar alimento', haz: { escribe: 'plátano' } },
    { t: 'Abre el resultado para ajustar la cantidad.', en: 'boton:Plátano', haz: 'pulsa', hasta: 'campo:Cantidad' },
    { t: 'Indica 2 piezas.', en: 'campo:Cantidad', haz: { escribe: '2' } },
    { t: 'Regístralo.', en: 'boton:Apuntar', haz: 'pulsa' },
  ], criterio: 'Elige el alimento por su estado, crudo o cocinado, antes que por la marca.' },

  { id: 'apuntar-rapido', t: 'Registro en un toque', s: 'Repetir alimentos habituales con su cantidad.', desde: '/dieta', previa: [APUNTA], sale: EN, claves: 'rapido repetir habitual lo de siempre', pasos: [
    { t: '«Lo de siempre» ordena lo que más registras.', en: 'boton:Lo de siempre', haz: 'pulsa' },
    { t: 'El botón de la derecha lo registra con la cantidad habitual.', en: 'boton:Apuntar Plátano', haz: 'pulsa' },
    { t: 'Termina.', en: 'boton:Listo', haz: 'pulsa' },
  ], criterio: 'Comprueba la cantidad propuesta la primera vez: se repetirá en cada toque.' },

  { id: 'cantidades', t: 'Gramos y piezas', s: 'Elegir la medida y evitar errores de escala.', desde: '/dieta', previa: [APUNTA, { t: '', en: 'boton:Plátano', haz: 'pulsa', hasta: 'campo:Cantidad' }], sale: EN, claves: 'gramos piezas cantidad medida racion unidades', pasos: [
    { t: 'Cambia la medida a gramos.', en: 'boton:Gramos', haz: 'pulsa' },
    { t: 'Introduce 150.', en: 'campo:Cantidad', haz: { escribe: '150' } },
    { t: 'Los valores se recalculan con la cantidad.', en: 'boton:Apuntar' },
    { t: '¿Se pesa el plátano con piel?', pregunta: { op: ['Sí', 'No: solo la parte comestible'], bien: 1, porque: 'Los valores se refieren a lo que se come. La piel puede suponer un tercio del peso.' } },
  ], criterio: 'Pesa lo más denso en calorías (aceite, frutos secos, cereal). En las verduras el margen de error importa poco.' },

  { id: 'favoritos', t: 'Guardar favoritos', s: 'Tener a mano los alimentos frecuentes.', desde: '/dieta', previa: [APUNTA, { t: '', en: 'boton:Plátano', haz: 'pulsa', hasta: 'campo:Cantidad' }], sale: EN, claves: 'favorito estrella guardar alimento', pasos: [
    { t: 'Guarda este alimento en favoritos.', en: 'boton:Guardar en favoritos', haz: 'pulsa' },
    { t: 'A partir de ahora aparece en la pestaña Favoritos del buscador.' },
  ] },

  { id: 'codigo-barras', t: 'Leer un código de barras', s: 'Localizar un producto envasado.', desde: '/dieta', previa: [APUNTA], sale: EN, claves: 'escanear codigo barras producto etiqueta', pasos: [
    { t: 'Desde aquí se abre el lector.', pq: 'La imagen se lee en tu móvil: no se guarda ni se envía. Si el producto no está, se consulta por su código.', en: 'boton:Escanear código de barras' },
    { t: 'El producto encontrado indica 380 kcal por 100 g y el envase, 410. ¿Qué dato usas?', pregunta: { op: ['El de la app', 'El del envase'], bien: 1, porque: 'La etiqueta manda. Las bases de datos abiertas pueden estar desactualizadas.' } },
  ], criterio: 'Contrasta la primera lectura de cada producto con su etiqueta.' },

  { id: 'contarlo', t: 'Describir una comida', s: 'Registrar un plato escribiéndolo.', desde: '/dieta', previa: [APUNTA, { t: '', en: 'boton:Contarlo', haz: 'pulsa', hasta: 'campo:Qué has comido' }], sale: EN, claves: 'contar escribir describir comida texto restaurante', pasos: [
    { t: 'Escribe alimentos y cantidades en una frase.', en: 'campo:Qué has comido', haz: { escribe: '200 g de arroz, una pechuga de pollo y una manzana' } },
    { t: 'La app identifica cada alimento. Comprueba lo que ha entendido antes de registrar.', en: 'campo:Qué has comido' },
  ], criterio: 'Incluye siempre la grasa de cocinado: es lo que más se olvida y lo que más suma.' },

  { id: 'a-mano', t: 'Introducir valores a mano', s: 'Cuando solo conoces la información nutricional.', desde: '/dieta', previa: [APUNTA, { t: '', en: 'boton:A mano', haz: 'pulsa', hasta: 'campo:Calorías' }], sale: EN, claves: 'manual calorias macros valores etiqueta', pasos: [
    { t: 'Calorías de la ración.', en: 'campo:Calorías', haz: { escribe: '520' } },
    { t: 'Proteína, en gramos.', en: 'campo:Proteína', haz: { escribe: '35' } },
    { t: 'Hidratos.', en: 'campo:Hidratos', haz: { escribe: '55' } },
    { t: 'Grasa.', en: 'campo:Grasa', haz: { escribe: '16' } },
    { t: '35 g de proteína, 55 de hidratos y 16 de grasa. ¿Son coherentes 520 kcal?', pregunta: { op: ['Sí', 'No, deberían ser unas 400'], bien: 0, porque: '35 × 4 + 55 × 4 + 16 × 9 = 504 kcal. La diferencia es de redondeo.' } },
  ], criterio: 'Comprueba si la etiqueta da valores por ración o por 100 g.' },

  { id: 'fuera-plan', t: 'Comer algo distinto de lo previsto', s: 'Sustituir una comida por lo que has tomado.', desde: '/dieta', sale: EN, claves: 'saltarse dieta otra cosa fuera plan trampa', pasos: [
    { t: 'En la comida correspondiente, indica que has comido otra cosa.', en: 'boton:He comido otra cosa', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Has cenado de más. ¿Qué haces al día siguiente?', pregunta: { op: ['Ayunar hasta la cena', 'Volver al plan con normalidad', 'Doblar el cardio'], bien: 1, porque: 'Compensar inicia un ciclo de restricción y exceso. Registrarlo y continuar es lo que sostiene el resultado.' } },
  ], criterio: 'Registrar una desviación no es una falta: es información.', error: 'Dejar la comida sin registrar para no verla.' },

  { id: 'equivalencias', t: 'Sustituciones equivalentes', s: 'Cambiar un alimento sin alterar la comida.', desde: '/dieta', sale: EN, nivel: 2, claves: 'cambiar alimento sustituir equivalente intercambio', pasos: [
    { t: 'La dieta puede incluir alternativas ya calculadas por tu preparador. Úsalas antes de improvisar.', en: 'css:.se-come' },
    { t: 'No tienes arroz. ¿Qué intercambio mantiene la función del plato?', pregunta: { op: ['Pasta o patata, ajustando la cantidad', 'Aguacate', 'Más pollo'], bien: 0, porque: 'Se cambia dentro del mismo grupo: hidrato por hidrato, proteína por proteína.' } },
    { t: '¿El intercambio se hace gramo por gramo?', pregunta: { op: ['Sí', 'No'], bien: 1, porque: '100 g de patata cruda aportan mucha menos energía que 100 g de arroz crudo. Hay que igualar el nutriente, no el peso.' } },
  ], criterio: 'Mismo grupo, mismo nutriente principal, cantidad recalculada.' },

  { id: 'cambiar-alimento', t: 'Usar una alternativa del plan', s: 'Cambiar hoy un alimento por otro que ha dejado tu preparador.', desde: '/dieta', previa: [{ t: '', en: 'boton:Comida', haz: 'pulsa', opcional: true }], sale: EN, claves: 'cambiar alimento alternativa arroz pasta no tengo sustituir hoy opcion', pasos: [
    { t: 'Debajo de cada alimento se indica si tiene cambios. Abre el arroz o la pasta, lo que te toque hoy.', en: ['boton:Arroz blanco', 'boton:Pasta'], haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Cada alternativa lleva su cantidad y la diferencia real con lo previsto. Elige la primera.', pq: 'Solo salen las que ha dejado tu preparador. La app no inventa sustituciones.', en: ['boton:Hoy Pasta', 'boton:Hoy Arroz'], haz: 'pulsa' },
    { t: 'Hoy ya aparece tu cambio, y al marcar la comida se suman sus valores. Mañana vuelve lo del plan.', en: ['boton:Pasta', 'boton:Arroz blanco'] },
  ], criterio: 'Usa el cambio con su cantidad, no con la del alimento original.' },

  { id: 'medidas-casa', t: 'Piezas, tallas y cocinado', s: 'Cumplir los gramos sin complicarte.', desde: '/dieta', sale: EN, claves: 'huevos talla medio huevo cucharada pieza medidas caseras cocido crudo pesa', pasos: [
    { t: 'Toca un alimento para ver cómo medirlo.', en: 'css:.se-come .fila-boton', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Aquí se dice si se pesa en crudo, cuánto pesará cocinado y qué cambios tiene.', en: 'boton:Cerrar', haz: 'pulsa' },
    { t: 'Tu plan pide 150 g de huevo. ¿Cómo lo resuelves?', pregunta: { op: ['Con 2 huevos y medio', 'Con 3 huevos de talla M, o batiendo 3 y pesando 150 g'], bien: 1, porque: 'Un huevo M pesa unos 51 g sin cáscara y uno L, unos 60. Tres M son casi 150 g; batirlos y pesar es exacto.' } },
  ], criterio: 'Los gramos mandan. La medida de casa es para no sacar la báscula cada vez.' },

  { id: 'con-lo-que-tengo', t: 'Cocinar con lo que tienes', s: 'Encontrar comidas del plan a partir de ingredientes.', desde: '/dieta', sale: EN, claves: 'ingredientes nevera cocinar que hago receta', pasos: [
    { t: 'Abre la selección de ingredientes.', en: 'boton:Con lo que tengo', haz: 'pulsa', hasta: 'boton:Cerrar' },
    { t: 'Marca lo que tienes y se ordenan las comidas de tu dieta que puedes preparar.', en: 'titulo:' },
    { t: 'Cierra.', en: 'boton:Cerrar', haz: 'pulsa' },
  ], criterio: 'Solo propone comidas que ya están en tu plan.' },

  { id: 'comida-libre', t: 'Comida libre', s: 'Registrarla para que no distorsione el análisis.', desde: '/dieta', previa: [APUNTA, { t: '', en: 'boton:Contarlo', haz: 'pulsa', hasta: 'campo:Qué has comido' }], sale: EN, claves: 'comida libre trampa cheat celebracion', pasos: [
    { t: 'Describe la comida.', en: 'campo:Qué has comido', haz: { escribe: 'una pizza de queso y jamón' } },
    { t: 'Márcala como comida libre.', pq: 'Tu preparador distingue así una celebración prevista de una dificultad para seguir la dieta.', en: 'campo:Comida libre', haz: 'pulsa' },
  ], criterio: 'La frecuencia la fija tu preparador. Una comida libre no es un día libre.' },

  { id: 'calidad-dieta', t: 'Lo comido frente a lo previsto', s: 'Leer la comparación de cada día.', desde: '/dieta', sale: EN, nivel: 2, claves: 'grafico calorias comparar previsto real historial dieta', pasos: [
    { t: 'Despliega las calorías del día. Debajo está el gráfico.', en: 'boton:Calorías y macros', haz: 'pulsa', opcional: true },
    { t: 'Cambia el gráfico por la tabla.', en: 'boton:Ver tabla', haz: 'pulsa' },
    { t: 'Un día sin registros aparece vacío, no como cero.', en: 'boton:Ver gráfico' },
    { t: 'Tu media registrada es de 1.900 kcal y el peso no baja. ¿Qué es lo más probable?', pregunta: { op: ['Metabolismo lento', 'Faltan cosas por registrar', 'La dieta está mal calculada'], bien: 1, porque: 'Aceites, salsas, picoteo y bebidas se omiten con frecuencia. Antes de recortar, se revisa el registro.' } },
  ] },

  { id: 'dieta-flexible', t: 'Dieta flexible e híbrida', s: 'Trabajar con objetivos en lugar de menú.', desde: '/dieta', mundo: 'flexible', sale: EN, nivel: 2, claves: 'flexible hibrida macros objetivos libre', pasos: [
    { t: 'Con este formato tienes objetivos diarios y eliges los alimentos.', en: 'css:main h1' },
    { t: 'Te faltan 40 g de proteína y 300 kcal para acabar el día. ¿Qué encaja?', pregunta: { op: ['Un puñado grande de nueces', 'Pescado blanco o pollo con verdura', 'Pan con aceite'], bien: 1, porque: '40 g de proteína aportan 160 kcal. Necesitas una fuente magra para que el resto quepa en 300.' } },
  ], criterio: 'Reparte la proteína desde la primera comida: al final del día es difícil de recuperar.' },

  { id: 'comer-fuera', t: 'Comer fuera de casa', s: 'Elegir y estimar sin báscula.', desde: '/dieta', sale: EN, nivel: 2, claves: 'restaurante viaje fuera estimar sin pesar', pasos: [
    { t: 'Sin báscula, estima por comparación con raciones que ya hayas pesado en casa.' },
    { t: '¿Qué plato permite una estimación más fiable?', pregunta: { op: ['Pescado a la plancha con patata cocida', 'Lasaña de la casa', 'Arroz caldoso'], bien: 0, porque: 'Los ingredientes están separados y a la vista. En platos mezclados no se sabe cuánta grasa llevan.' } },
    { t: 'Al terminar, regístralo desde aquí.', en: 'boton:Apuntar comida' },
  ], criterio: 'Una estimación razonable es preferible a un día sin datos.' },
] }

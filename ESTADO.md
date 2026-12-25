# Estado

Para reanudar: leer este archivo y `DECISIONES.md`. Rama de trabajo: `claude/awesome-shannon-q0fj7m`. Publicar: `PUESTA_EN_MARCHA.md`.

## Cierre del día, sonido y primera entrada (25/12/2026)
- [x] Recordatorio por la noche si queda algo por apuntar: uno al día, 21:30 o la hora que elija cada uno en Ajustes. Activo en el servidor real. Solo llega a quien pulsa «Activar avisos»; en iPhone, con la app instalada
- [x] Sonido en la app instalada: se recupera al volver de otra app o de una llamada. **Sin comprobar en un iPhone de verdad**
- [x] Arreglado: al aceptar el permiso, o al entrar por primera vez en un móvil, la pantalla se caía. `tests/ganchos.test.ts` lo vigila
- [x] Pruebas con base de datos repetidas: servidor, asesoría y avisos

## La forja (25/12/2026)
- [x] Una sola escultura en toda la app: bronce negro pulido con el músculo que trabaja al rojo, en portada, demostraciones, fotos y sesión de entreno
- [x] Portadas con una palabra gigante detrás de la cabeza; en Dieta manda lo que queda por comer y en Progreso, la cifra del ejercicio, que cambia al recorrer la curva
- [x] El músculo arde por dentro: calor horneado del borde al centro y halo calculado, tapado por lo que tenga delante
- [x] Las 230 fotos rehechas al doble de tamaño (unas 11 KB); la biblioteca es una galería por zonas
- [x] Progreso: todos los ejercicios con su trazo y lo que han subido; al tocar uno pasa a ser el protagonista
- [x] El fallo típico lo comete la figura, con la zona que se equivoca marcada
- [x] Series de aproximación calculadas, con los discos de cada una
- [x] Lista de la compra que sale del menú, en medidas de cocina
- [x] Medidas colgadas del cuerpo, como en el patrón de un sastre: se toca una y arde su zona
- [x] Preparador: al resolver un pendiente, el siguiente queda a un toque; Ctrl K lleva a cualquier atleta, sección o ejercicio
- [ ] Pruebas con base de datos sin repetir: no cambia nada de la base

## El atleta es una persona (25/12/2026)
- **Piel de verdad** con bronceado de competición; el músculo que trabaja sigue ardiendo. La portada conserva la escultura de bronce.
- **Manos con sus quince falanges**: agarran la barra con el pulgar cruzado, apoyan la palma en el suelo o el banco y quedan sueltas cuando no cogen nada.
- **Zapatilla de entrenar modelada por SAYAGO**, con entresuela, cordones y calcetín. Pelo más corto, cejas, pestañas y patillas.
- **Proporciones de persona**, no de escaparate: 110 cm de pecho y 36 de brazo (`tools/render/16-talla.py`).
- **Movimiento limpio**: tres planos fijos, repetición con pausa arriba y abajo, parpadeo y la barra que cede desde 50 kg. Fuera cámara en mano, muecas, temblor y carne que se mueve: a Sergio no le gustaron.
- Las 230 fotos, rehechas con esta figura.
- Grabar un ejercicio en vídeo: `node tools/maniqui/clip.cjs salida.mp4 curl-barra 0 9.4`. Fluidez en un móvil de verdad, **sin medir**.

## Vídeos rodados (25/12/2026)
- **Hay un gimnasio detrás**: trazado con luz real (Cycles) con las máquinas de la propia app, ventanal de noche, mancuerneros y el nombre en luz, desenfocado como en un objetivo. Pesa 86 KB y funciona sin conexión. Al girar, el fondo se mueve con su perspectiva.
- **El vídeo ocupa toda la pantalla del móvil**; mandos y consejo flotan encima y lo demás sube al deslizar.
- **Está montado**: general, músculo más despacio y el otro ángulo, con la cámara quieta y cortes entre repeticiones. Cada plano elige un giro desde el que no tape nada, y el del músculo se decide midiendo cuánta superficie encendida queda a la vista (`src/maniqui/rodaje.ts`).
- Con el teléfono tumbado, los mandos van al lado del atleta.
- El brillo de la piel ya no chispea.
- Las 230 fotos, rehechas en el mismo gimnasio.
- Repaso de todos los planos: `node tools/maniqui/planos.cjs salida.jpg todos 120 176 3 0 24`. Fluidez en un móvil de verdad, **sin medir**.

## La cámara cuenta (25/12/2026)
- **En la serie, «Cámara»**: apoyas el móvil, te detecta, cuenta atrás y cuenta las repeticiones con la cifra detrás de tu cuerpo, en voz alta si quieres. Se cierra sola al parar y rellena las repeticiones.
- Mide el recorrido de cada una frente al de la técnica y los segundos de cada subida; queda guardado con la serie.
- En un vídeo del chat, «Contar y medir las repeticiones» deja la respuesta escrita.
- Todo ocurre en el dispositivo: la imagen no se guarda ni se envía. Unos 20 MB la primera vez; después, sin conexión.
- Comprobado con la escultura rodada (8 de 8, 98° medidos de 99°) y con la foto de una persona. **Sin comprobar con una persona entrenando ni en un móvil de verdad.**
- 182 ejercicios. Quedan fuera los de recorrido muy corto (gemelos, encogimientos), los giros y los alternos.
- Pruebas: `tests/repes.test.ts` y `tests/e2e/camara.mjs`.

## Movimiento e importador (25/12/2026)
- **Un solo sistema de movimiento** (`src/ui/movimiento.ts`). Las pantallas se empujan según hacia dónde vas y la estatua no se va nunca. «Empezar» se pone al rojo y crece hasta ser el entreno; al cambiar de ejercicio solo cambia la losa de los kilos; al salir, baja. El vídeo nace de la foto que tocas y vuelve a ella. En el móvil, las hojas se cierran bajándolas con el dedo.
- Se puede cambiar de idea a medio paso. Con «menos movimiento» no se mueve nada.
- Prueba propia: `tests/e2e/movimiento.mjs`. Las demás van sin transiciones.
- **El importador de rutinas entiende la plantilla nueva**: «Objetivo», «Clave», técnicas por semana y la fecha real de cada entreno hecho.
- Sin medir: la fluidez en un móvil de verdad.

## Segunda vuelta de la evolución (25/12/2026)
- [x] Máquina ocupada: el atleta cambia el ejercicio por otro que trabaja lo mismo, con foto y lo que levantó la última vez. Solo vale para hoy; el preparador ve lo que se ha hecho
- [x] El descanso ocupa el plató: cuenta atrás legible desde el banco, siguiente serie y qué discos cargar
- [x] Cierre del entreno con cada ejercicio frente a la última vez
- [x] No se guarda una serie a 0 kg por no haber puesto el peso
- [x] Vídeos de los atletas: la técnica en 3D al lado, en su ángulo y a su ritmo, con lo que dura cada mitad de la repetición
- [x] Correcciones dibujadas sobre el fotograma y enviadas al chat, con la técnica al lado
- [x] Demostraciones: al girar, la torre que tapa al atleta se vuelve cristal
- [x] «Tu día» con diales, guardado solo y botella de cristal que se llena al tocarla
- [ ] Pruebas con base de datos sin repetir: no cambia nada de la base

## Evolución integral (25/12/2026)
- [x] Pantalla de series: el atleta en su máquina, con los kilos que se van a hacer. Se mueve al llegar y al cambiar el peso, aprieta al guardar y se queda quieto para no gastar batería. Se gira con el dedo
- [x] Foto real de los 230 ejercicios con su aparato, en Hoy, Entreno, Técnica, biblioteca, editor y pedidos (unas 5 KB cada una)
- [x] Estatua y maniquí con proporciones de persona real, sin perder relieve
- [x] Preparador: la app calcula lo que gasta el atleta de verdad con lo que come y lo que pesa, dice si toca cambiar la dieta y deja el borrador hecho
- [x] Preparador: respuesta a la revisión escrita con los datos de la semana, para repasar y enviar
- [x] Atleta: su entreno en una imagen vertical para compartir, sin nombre ni datos del cuerpo
- [x] La pantalla no se apaga durante el entreno (móviles que lo permiten)
- [x] Placa, topes y palancas de seguro en las máquinas de discos

## Demostraciones realistas (25/12/2026)
- [x] Atleta con piel fotográfica, ojos, zapatillas y calcetines; músculo que trabaja en rojo; bordes de músculo y pantalón limpios
- [x] Máquinas con tubo de sala, soldaduras, tornillos, torre de placas carenada y partes móviles en grafito; silla romana y tobillera nuevas
- [x] Cada cuerpo apoya en su cojín: respaldos de prensa, hack, péndulo, sentadilla en V y prensa horizontal rehechos (estaban inclinados al revés) y 64 ejercicios ajustados por medida
- [x] Malla de entrenar a medio muslo; remo en polea con bastidor propio, búlgara con el pie encima del banco, press declinado apoyado
- [x] Codos y rodillas dentro de lo humano y piel sin atravesar el suelo, medido en todos los ejercicios
- [x] Título y botones de la demostración ya no tapan al atleta en escritorio
- [ ] Pruebas con base de datos (servidor, asesoría, avisos) sin repetir en esta versión: no cambia nada de la base

## Demostraciones, máquinas y maniquí (madrugada del 25/12/2026)
- [x] Maniquí nuevo: malla que se dobla bien envuelta sobre la escultura, cara, pelo corto, venas y fibra; fronteras de músculo lisas; sin picos al abrir las piernas
- [x] 230 ejercicios con demostración (eran 126): variantes de agarre, ángulo, apoyo y carga, brazos independientes, landmine, pesa rusa y máquinas de discos nuevas
- [x] A una mano o a una pierna solo se enciende el lado que trabaja, y los discos se cuentan de ese lado
- [x] Cada repetición dibuja en el aire el camino real de la carga: la barra desde su punta, la mancuerna, el pie o la cadera
- [x] La cámara de los 230 elegida midiendo cuánto músculo se ve; 108 corregidas. La figura nunca queda bajo el título
- [x] Figura de portada nueva, la misma persona que hace los ejercicios, nítida también mientras gira y con el contorno limpio
- [x] Axila sin muesca al subir los brazos (jalón, dominadas, press por encima de la cabeza)
- [x] Con una demostración abierta, la estatua de detrás descansa: antes se dibujaban las dos
- [x] Buscador que entiende la jerga del gimnasio (swing, landmine, RDL, Smith, skull crusher) y, al cambiar un ejercicio, delante los que trabajan lo mismo
- [x] El importador de Excel sigue acertando con la biblioteca ampliada (prueba fija)

## Transformación visual (noche del 24/12/2026)
- [x] Nueva dirección de arte en todas las pantallas: plató a oscuras, atleta de grafito, fuego solo donde hay trabajo; Archivo como única letra; icono, gráficos 3D, agua, navegación y diálogos rehechos
- [x] Demostraciones: motor de luz nuevo, fibras musculares, máquinas negras y acero, encuadre automático, reproductor a sangre; los 126 repasados
- [x] Figura principal renderizada de nuevo: 32 ángulos
- [x] El glúteo se ilumina con sus fibras; en Hip thrust y abducción antes no se veía nada encendido
- [x] Entreno: cabeza y músculo enteros bajo los mandos. Bloques: series reales de cada semana sobre cada barra
- [x] Escritorio del preparador: rutina en dos columnas, biblioteca en tres, todo alineado con la cabecera
- [x] Verificado en la dirección real con las cuentas de prueba, incluido cerrar sesión con dos pestañas abiertas
- [ ] Fluidez del 3D en un teléfono de verdad: aquí no hay GPU para medirla

## Fase 1, terminada y probada en local
- [x] Acceso por invitación de un uso, dos papeles, recuperación de contraseña, consentimiento
- [x] Permisos por fila: un cliente no lee ni escribe lo de otro ni ve borradores
- [x] Rutina y dieta: borrador, diferencias, motivo, aprobación, caducidad
- [x] Registro de series con referencia, descanso, marca, aviso de peso raro, editar y borrar, sin conexión
- [x] Tareas, objetivos, mensajes en tiempo real, revisión semanal con respuesta
- [x] «Pendiente de mí»: por urgencia, con contador, enlaza y desaparece al resolverlo
- [x] Exportar, retirar permiso, borrar cuenta, copia y restauración
- [x] Responsable de los datos (lo rellena el preparador), política de privacidad enlazada y con dirección propia
- [x] Instalable en iPhone y Android, con notch e instrucciones dentro de la app
- [x] Tema oscuro de serie, claro y automático con contraste AA; instalable y sin conexión

- [x] Rediseño completo: 32 ángulos de estatua renderizados, repasados contraste (dos temas), móviles, series (360, 390 y 1440), botones (390 y 1440) y asesoría con servidor local
- [x] Corregido: un dato que llegaba a mitad de una revisión borraba lo escrito, y la app se rompía justo después de aceptar el consentimiento

## Falta
- [x] Proyecto real de Supabase «SAYAGO App» (gratuito, Fráncfort): esquema idéntico al del repositorio, 23 comprobaciones de permisos y prueba con tres navegadores (preparador asigna, le llega al cliente, la otra clienta no lo ve)
- [x] Alta con invitación sin depender del correo de Supabase
- [x] `tests/e2e/botones.mjs`: más de 1.100 mandos pulsados uno a uno en todas las pantallas, a 390 y 1440 px, sin errores
- [x] Entrar con usuario o correo; cambiar la contraseña en Ajustes
- [x] Web publicada en <https://sayago-app.vercel.app> para la prueba, comprobada con las tres cuentas en la dirección real: se vuelve a publicar sola con cada push
- [ ] Antes de clientes reales: cambiar las contraseñas de prueba y poner el responsable verdadero
- [x] Icono: la S cruzada por una mancuerna (`tools/icono.mjs`), con original de 1024 px para las tiendas
- [x] Preparada para Cloudflare (`wrangler.jsonc`), comprobada en su servidor local: cabeceras, rutas y sin conexión. Queda en reserva: Sergio ha decidido seguir en Vercel
- [ ] Probar en un iPhone y un Android de verdad
- [x] Vídeo propio del preparador, privado (en la fase 1)
- [x] Rediseño completo alrededor de la estatua: cada ejercicio enfoca y dora su músculo; sonidos nuevos
- [x] La estatua cumple una función propia en Hoy, Entreno, Dieta, Cuerpo, Progreso, Revisión y Equipo; «Tu semana» en Hoy
- [x] Seguimiento: agua, peso, diario de 11 apartados, medidas y pliegues con cinta en 3D, fotos comparables, resumen semanal automático e importador de la hoja de seguimiento
- [x] Ejercicios con demostración en 3D interactiva y con el peso de la serie; máquinas nuevas con mecánica real
- [x] Figura nueva, desde cero: hombre atlético con piel, cara, pelo y pantalón, 45 porciones musculares; misma anatomía en el maniquí en 3D y en la estatua. Se regenera con `tools/render`
- [x] Cuestionario inicial, bloques por semanas, plantillas, respuestas guardadas; importar rutinas y dietas de Excel
- [x] Avisos en el móvil (`supabase/functions/avisar`), con prueba de punta a punta en `tests/e2e/avisos.mjs`. Activos en el servidor real; falta verlos llegar a un teléfono
- [x] Dieta del cliente de un vistazo y biblioteca por zonas para el preparador
- [x] Notas del 0 al 10 por apartado, con su evidencia, en `CALIDAD.md`
- [ ] Cada cliente tiene que aceptar el permiso dentro de la app; hasta entonces la base de datos no admite sus datos

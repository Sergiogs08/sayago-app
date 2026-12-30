import type { Rol } from './tipos.ts'
/** Lo que más se pregunta, con la respuesta corta y la lección que lo enseña */
export const DUDAS: { rol: Rol; q: string; r: string; leccion: string }[] = [
  { rol: 'atleta', q: '¿Pierdo la sesión si me quedo sin cobertura?', r: 'No. Todo se guarda primero en tu móvil y se envía cuando vuelves a abrir la app con conexión.', leccion: 'sin-conexion' },
  { rol: 'atleta', q: 'He cerrado la app a mitad del entreno.', r: 'La sesión sigue abierta. En Hoy aparece «Seguir entrenando» y vuelves a la serie en la que estabas.', leccion: 'retomar' },
  { rol: 'atleta', q: 'He abierto el entreno sin querer.', r: 'Pulsa «Terminar entreno» y ciérralo sin apuntar nada. Sin ninguna serie no cuenta, y podrás empezarlo cuando toque.', leccion: 'terminar' },
  { rol: 'atleta', q: 'Me he equivocado al apuntar una serie.', r: 'Toca la serie guardada y corrígela. En una sesión ya cerrada, hazlo desde Entreno, Sesiones.', leccion: 'corregir-serie' },
  { rol: 'atleta', q: '¿Y si no sé cuántas repeticiones me quedaban?', r: 'Guarda la serie sin RIR. Un dato que falta confunde menos que uno inventado.', leccion: 'sin-rir' },
  { rol: 'atleta', q: 'Mi gimnasio no tiene esa máquina.', r: 'Cambia el ejercicio solo para hoy, o guarda otro gimnasio con sus máquinas.', leccion: 'cambiar-ejercicio' },
  { rol: 'atleta', q: 'He comido algo que no estaba en la dieta.', r: 'Regístralo como «He comido otra cosa». No borra tu plan ni resta nada: ayuda a ajustarlo.', leccion: 'fuera-plan' },
  { rol: 'atleta', q: 'Hoy he subido un kilo. ¿Va mal?', r: 'Un día suelto cambia por agua, sal o digestión. Mira la media de siete días.', leccion: 'peso-tendencia' },
  { rol: 'atleta', q: '¿Dónde leo lo que me respondió mi preparador?', r: 'En Progreso, Revisión: abre la semana y verás la respuesta debajo de lo que enviaste.', leccion: 'leer-respuesta' },
  { rol: 'atleta', q: 'Me molesta algo al entrenar.', r: 'Para ese ejercicio y anótalo ahí mismo, con la zona. Si el dolor es fuerte o no cede, consulta con un médico.', leccion: 'molestia-entreno' },
  { rol: 'atleta', q: 'Esta semana no puedo entrenar.', r: 'Avisa con las fechas. Tu rutina espera y los días de pausa no cuentan como fallos.', leccion: 'ausencia' },
  { rol: 'preparador', q: '¿Cuándo ve el asesorado lo que cambio?', r: 'Cuando apruebas. Hasta entonces es un borrador que solo ves tú.', leccion: 'borrador' },
  { rol: 'preparador', q: '¿La app cambia algo por su cuenta?', r: 'No. Prepara análisis, borradores y opciones. Los envías o los apruebas tú, uno a uno.', leccion: 'borrador-respuesta' },
  { rol: 'preparador', q: '¿Quién ve las notas privadas?', r: 'Solo tú. No salen en la app del asesorado ni en el informe.', leccion: 'nota-privada' },
  { rol: 'preparador', q: '¿Puedo recuperar una rutina anterior?', r: 'Sí. Cada aprobación queda guardada como versión y se puede usar de nuevo como borrador.', leccion: 'versiones' },
  { rol: 'preparador', q: '¿La app cobra las cuotas?', r: 'No. Anota lo que ya has cobrado y lo que falta. No mueve dinero ni avisa a nadie.', leccion: 'registrar-pago' },
]

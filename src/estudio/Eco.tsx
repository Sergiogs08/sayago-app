import { useEffect, useRef, useState } from 'react'
import { Link } from 'wouter'
import { correccionViva, ecoDeSerie, evaluacionDe, estadoCorreccion } from '../dominio/tecnica.ts'
import type { Toma } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { MandarVideo } from '../ui/Enviar.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { acusar } from './acciones.ts'
import { Escuchar } from './Voz.tsx'

/** SAYAGO ECHO en el entreno: la indicación que toca antes de esta serie, a un toque y sin tapar el registro */
export function EcoSerie({ ejercicioId, n, total, serie, sesionId }: { ejercicioId: string; n: number; total: number; serie?: Toma['serie']; sesionId: string }) {
  const { d, x } = useSujeto(), e = ecoDeSerie(x, ejercicioId, n, total), viva = correccionViva(x, ejercicioId), [ab, abrir] = useState(false), visto = useRef('')
  useEffect(() => { if (ab && e && visto.current !== e.id) { visto.current = e.id; void acusar(d, x, e.id, 'eco') } }, [ab]) // eslint-disable-line
  if (!e && !viva) return null
  const texto = e?.texto ?? viva!.titulo, ej = d.ejercicios.get(ejercicioId), ev = viva && evaluacionDe(x, viva.id), espera = viva && estadoCorreccion(x, viva) === 'por-validar'
  return <><button type="button" className="eco" data-son="abre" onClick={() => abrir(true)}><Trazo n={e?.voz ? 'voz' : 'marca'} /><span className="recorta">{texto}</span><span className="oculto">. Abrir la indicación de tu preparador</span></button>
    {ab && <Dialogo titulo="Tu preparador te recuerda" cerrar={() => abrir(false)}><p className="leer"><b>{texto}</b></p>{e?.voz && <Escuchar voz={e.voz} grande texto="Escuchar" />}
      {ev?.texto && <p className="suave">La última vez te dijo: «{ev.texto}»</p>}
      {viva && <Link href={`/correccion/${viva.id}`} className="boton lleno"><Trazo n="ver" />Ver mi corrección</Link>}
      {viva && !espera && <MandarVideo atletaId={x.id} marca={{ ejercicioId, titulo: ej?.nombre, de: viva.id, sesionId, ...(serie && { serie }) }} clase="boton lleno"><Trazo n="camara" />Grabar esta serie</MandarVideo>}
      {espera && <p className="suave">Tu nueva serie ya está enviada. Te dirá cómo la ve.</p>}</Dialogo>}</>
}

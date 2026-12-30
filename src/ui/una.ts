import { useRef } from 'react'
/** Una acción cada vez: mientras no acaba, los demás toques no hacen nada. Así un doble toque no apunta dos veces. */
export function useUna() {
  const va = useRef(false)
  return async <T,>(f: () => Promise<T>): Promise<T | undefined> => { if (va.current) return undefined; va.current = true; try { return await f() } finally { va.current = false } }
}

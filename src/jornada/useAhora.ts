import { useEffect, useState } from 'react'
// "inline" mete el worker dentro del código, para que la app siga siendo un solo archivo.
import Reloj from './reloj.worker.ts?worker&inline'

/** Hora actual, actualizada en cada cambio de segundo, también en segundo plano. */
export function useAhora(): Date {
  const [ahora, setAhora] = useState(() => new Date())

  useEffect(() => {
    const reloj = new Reloj()
    // Siempre se lee el reloj real: aunque un aviso llegue tarde, no se acumula retraso.
    reloj.onmessage = () => setAhora(new Date())
    return () => reloj.terminate()
  }, [])

  return ahora
}

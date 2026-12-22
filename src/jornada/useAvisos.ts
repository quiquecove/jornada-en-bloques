import { useEffect, useRef, useState } from 'react'
import { avisoDeCambio, type Aviso } from './avisos'
import type { Bloque } from './tipos'

const PREFERENCIA = 'avisos-activados'

export type EstadoAvisos = 'activados' | 'desactivados' | 'bloqueados' | 'no-disponibles'

function estadoInicial(): EstadoAvisos {
  // Fuera de localhost, el navegador solo permite notificaciones por HTTPS.
  if (!('Notification' in window) || !window.isSecureContext) return 'no-disponibles'
  if (Notification.permission === 'denied') return 'bloqueados'
  const activados = Notification.permission === 'granted' && localStorage.getItem(PREFERENCIA) === 'si'
  return activados ? 'activados' : 'desactivados'
}

function mostrar({ titulo, cuerpo }: Aviso, etiqueta: string) {
  // Con la misma etiqueta, dos pestañas abiertas producen un solo aviso.
  const notificacion = new Notification(titulo, { body: cuerpo, tag: etiqueta })
  notificacion.onclick = () => {
    window.focus()
    notificacion.close()
  }
}

/** Avisa con una notificación cuando la hora cambia el bloque actual, salvo en silencio. */
export function useAvisos(bloques: Bloque[], ahora: Date, enSilencio: boolean) {
  const [estado, setEstado] = useState(estadoInicial)
  const anterior = useRef(ahora)

  useEffect(() => {
    const antes = anterior.current
    anterior.current = ahora
    if (estado !== 'activados' || enSilencio) return

    const aviso = avisoDeCambio(bloques, antes, ahora)
    if (!aviso) return
    try {
      mostrar(aviso, `${aviso.titulo}-${aviso.cuerpo}-${ahora.toDateString()}`)
    } catch {
      setEstado('no-disponibles')
    }
  }, [bloques, ahora, estado, enSilencio])

  async function alternar() {
    if (estado === 'activados') {
      localStorage.removeItem(PREFERENCIA)
      setEstado('desactivados')
      return
    }

    const permiso = await Notification.requestPermission()
    if (permiso !== 'granted') {
      // 'default' significa que se cerró la pregunta sin responder: se puede volver a pedir.
      setEstado(permiso === 'denied' ? 'bloqueados' : 'desactivados')
      return
    }
    try {
      mostrar({ titulo: 'Avisos activados', cuerpo: 'Te avisaré en cada cambio de bloque.' }, 'avisos-activados')
      localStorage.setItem(PREFERENCIA, 'si')
      setEstado('activados')
    } catch {
      // Los navegadores móviles tienen Notification, pero no dejan crearla desde la página.
      setEstado('no-disponibles')
    }
  }

  return { estado, alternar }
}

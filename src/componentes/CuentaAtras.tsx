import type { ReactNode } from 'react'
import { formatearDuracion, type EstadoJornada } from '../jornada/estadoJornada'

interface Props {
  estado: EstadoJornada
  children?: ReactNode
}

export function CuentaAtras({ estado, children }: Props) {
  if (estado.tipo === 'terminada') {
    return (
      <section className="cuenta-atras">
        <h2>Jornada terminada</h2>
        <p>Hasta mañana.</p>
      </section>
    )
  }

  const enBloque = estado.tipo === 'en-bloque'
  const { siguiente } = estado

  return (
    <section className="cuenta-atras">
      <h2>{enBloque ? estado.bloque.titulo : 'Sin bloque ahora'}</h2>
      <p className="reloj" role="timer">
        {formatearDuracion(estado.segundosRestantes)}
      </p>
      <p>
        {siguiente
          ? `Después: ${siguiente.titulo}, a las ${siguiente.inicio}`
          : 'Es el último bloque del día'}
      </p>
      {children}
    </section>
  )
}

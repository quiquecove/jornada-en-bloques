import type { ReactNode } from 'react'
import { formatearDuracion, horaASegundos, type EstadoJornada } from '../jornada/estadoJornada'
import { totalEstudio, type Estudio } from '../jornada/metricas'
import { formatearMinutos } from '../jornada/semana'

interface Props {
  estado: EstadoJornada
  conSegundos: boolean
  estudioHoy: Estudio
  /** En una franja, para las vistas que no son la de hoy. */
  compacta: boolean
  children?: ReactNode
}

/** El bloque actual, a lo grande: la parte oscura es el tiempo que ya ha pasado. */
export function CuentaAtras({ estado, conSegundos, estudioHoy, compacta, children }: Props) {
  const losa = compacta ? 'losa compacta' : 'losa'
  if (estado.tipo === 'terminada') {
    const estudiado = totalEstudio(estudioHoy)
    return (
      <section className={`${losa} neutra`}>
        <h2>Jornada terminada</h2>
        {estudiado > 0 && <p className="reloj texto">{formatearMinutos(estudiado)}</p>}
        <p>{estudiado > 0 ? 'de estudio hecho hoy.' : 'Hoy no has marcado bloques de estudio. Si has hecho alguno, aún puedes marcarlo.'}</p>
      </section>
    )
  }

  const { siguiente, segundosRestantes } = estado
  const bloque = estado.tipo === 'en-bloque' ? estado.bloque : null
  const total = bloque ? horaASegundos(bloque.fin) - horaASegundos(bloque.inicio) : 0
  const pasado = bloque ? 1 - segundosRestantes / total : 0

  return (
    <section className={`${losa} ${bloque ? bloque.tipo.toLowerCase() : 'neutra'}`}>
      <div className="pasado" style={{ transform: `scaleX(${pasado})` }} />
      <h2>{bloque ? bloque.titulo : 'Sin bloque ahora'}</h2>
      {bloque && (
        <p className="tramo">
          {bloque.inicio} – {bloque.fin}
        </p>
      )}
      <p className={conSegundos ? 'reloj' : 'reloj texto'} role="timer">
        {conSegundos ? formatearDuracion(segundosRestantes) : formatearMinutos(Math.ceil(segundosRestantes / 60))}
      </p>
      <p>
        {siguiente ? `Después: ${siguiente.titulo}, a las ${siguiente.inicio}` : 'Es el último bloque del día'}
      </p>
      {children}
    </section>
  )
}

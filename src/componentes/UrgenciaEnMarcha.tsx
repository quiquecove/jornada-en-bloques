import { formatearDuracion } from '../jornada/estadoJornada'

interface Props {
  segundos: number
  compacta: boolean
  alTerminar: () => void
}

export function UrgenciaEnMarcha({ segundos, compacta, alTerminar }: Props) {
  return (
    <section className={`losa en-urgencia${compacta ? ' compacta' : ''}`}>
      <h2>Urgencia</h2>
      <p className="reloj" role="timer">
        {formatearDuracion(segundos)}
      </p>
      <p>Tiempo desde que empezó. No recibirás avisos de cambio de bloque.</p>
      <div className="botones">
        <button type="button" onClick={alTerminar}>
          Terminar urgencia
        </button>
      </div>
    </section>
  )
}

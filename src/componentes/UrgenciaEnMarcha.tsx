import { formatearDuracion } from '../jornada/estadoJornada'

interface Props {
  segundos: number
  alTerminar: () => void
}

export function UrgenciaEnMarcha({ segundos, alTerminar }: Props) {
  return (
    <section className="cuenta-atras en-urgencia">
      <h2>Urgencia</h2>
      <p className="reloj" role="timer">
        {formatearDuracion(segundos)}
      </p>
      <p>Tiempo desde que empezó. No recibirás avisos de cambio de bloque.</p>
      <button type="button" className="principal" onClick={alTerminar}>
        Terminar urgencia
      </button>
    </section>
  )
}

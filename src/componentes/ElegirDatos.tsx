import type { Datos } from '../jornada/datos'
import { aFecha } from '../jornada/semana'

const formato = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' })

function resumir({ hechos }: Datos): string {
  const ultimo = hechos.map((h) => h.fecha).sort().at(-1)
  if (!ultimo) return 'ningún bloque hecho'
  return `${hechos.length} ${hechos.length === 1 ? 'bloque hecho' : 'bloques hechos'}, el último el ${formato.format(aFecha(ultimo))}`
}

interface Props {
  aqui: Datos
  enNube: Datos
  alElegir: (cual: 'este-equipo' | 'nube') => void
}

export function ElegirDatos({ aqui, enNube, alElegir }: Props) {
  return (
    <section className="recuperar" role="alertdialog" aria-labelledby="titulo-elegir">
      <div>
        <h2 id="titulo-elegir">Tienes datos distintos aquí y en la nube</h2>
        <p>En este equipo: {resumir(aqui)}.</p>
        <p>En la nube: {resumir(enNube)}.</p>
      </div>
      <div className="botones">
        <button type="button" onClick={() => alElegir('este-equipo')}>
          Quedarme con los de este equipo
        </button>
        <button type="button" onClick={() => alElegir('nube')}>
          Usar los de la nube
        </button>
      </div>
    </section>
  )
}

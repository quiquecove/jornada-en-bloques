import type { EstudioPerdido } from '../jornada/urgencias'
import { NOMBRES_TIPO, type Bloque } from '../jornada/tipos'

interface Props {
  perdido: EstudioPerdido
  alRecuperar: (bloque: Bloque) => void
  alCerrar: () => void
}

export function RecuperarEstudio({ perdido: { materia, minutos, recuperable }, alRecuperar, alCerrar }: Props) {
  return (
    <section className="recuperar" role="status">
      <p>
        La urgencia se ha llevado {minutos} min de {NOMBRES_TIPO[materia].toLowerCase()}.
        {!recuperable && ' Hoy no quedan bloques de trabajo donde recuperarlos.'}
      </p>
      <div className="acciones">
        {recuperable && (
          <button type="button" className="principal" onClick={() => alRecuperar(recuperable)}>
            Recuperar a las {recuperable.inicio}
          </button>
        )}
        <button type="button" onClick={alCerrar}>
          {recuperable ? 'No hace falta' : 'Entendido'}
        </button>
      </div>
    </section>
  )
}

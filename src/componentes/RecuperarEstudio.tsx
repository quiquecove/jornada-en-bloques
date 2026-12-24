import type { EstudioPerdido } from '../jornada/urgencias'
import type { Bloque, TipoBloque } from '../jornada/tipos'

interface Props {
  perdido: EstudioPerdido
  nombres: Record<TipoBloque, string>
  alRecuperar: (bloque: Bloque) => void
  alCerrar: () => void
}

export function RecuperarEstudio({ perdido: { materia, minutos, recuperable }, nombres, alRecuperar, alCerrar }: Props) {
  return (
    <section className="recuperar" role="status">
      <p>
        La urgencia se ha llevado {minutos} min de {nombres[materia]}.
        {!recuperable && ' Hoy no quedan bloques de trabajo donde recuperarlos.'}
      </p>
      <div className="botones">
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

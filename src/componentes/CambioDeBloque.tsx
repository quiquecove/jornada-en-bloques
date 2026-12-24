import { esDescanso, esEstudio, type Bloque, type TipoBloque } from '../jornada/tipos'

interface Props {
  bloque: Bloque
  /** Materia a la que se pasa cuando el trabajo queda en espera. */
  estudio: TipoBloque
  nombres: Record<TipoBloque, string>
  alCambiar: (tipo: TipoBloque) => void
}

/** Para aprovechar la espera mientras trabaja el agente, o volver al trabajo cuando termina. */
export function CambioDeBloque({ bloque, estudio, nombres, alCambiar }: Props) {
  if (bloque.hecho || bloque.tipo === 'DAILY' || esDescanso(bloque.tipo)) return null
  const nuevo = esEstudio(bloque.tipo) ? 'TRABAJO' : estudio

  return (
    <button type="button" onClick={() => alCambiar(nuevo)}>
      Pasar este bloque a {nombres[nuevo]}
    </button>
  )
}

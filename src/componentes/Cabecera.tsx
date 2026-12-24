export type Vista = 'jornada' | 'metricas' | 'editor' | 'ajustes'

const VISTAS: Record<Vista, string> = {
  jornada: 'Hoy',
  metricas: 'Métricas',
  editor: 'Horario',
  ajustes: 'Ajustes',
}

interface Props {
  vista: Vista
  alCambiar: (vista: Vista) => void
}

export function Cabecera({ vista, alCambiar }: Props) {
  return (
    <header className="cabecera">
      <h1>Jornada en bloques</h1>
      <nav aria-label="Secciones">
        {(Object.keys(VISTAS) as Vista[]).map((clave) => (
          <button
            key={clave}
            type="button"
            aria-current={clave === vista ? 'page' : undefined}
            onClick={() => alCambiar(clave)}
          >
            {VISTAS[clave]}
          </button>
        ))}
      </nav>
    </header>
  )
}

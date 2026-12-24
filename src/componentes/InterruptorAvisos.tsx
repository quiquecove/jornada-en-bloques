import type { EstadoAvisos } from '../jornada/useAvisos'

const AYUDA: Partial<Record<EstadoAvisos, string>> = {
  bloqueados: 'El navegador tiene bloqueados los avisos. Permítelos en los ajustes del sitio y recarga la página.',
  'no-disponibles': 'Aquí no hay avisos: hace falta un navegador de escritorio y abrir la app en localhost o por HTTPS.',
}

interface Props {
  estado: EstadoAvisos
  alAlternar: () => void
}

export function InterruptorAvisos({ estado, alAlternar }: Props) {
  const ayuda = AYUDA[estado]

  return (
    <div>
      <label className="casilla">
        <input
          type="checkbox"
          checked={estado === 'activados'}
          disabled={ayuda !== undefined}
          aria-describedby={ayuda ? 'ayuda-avisos' : undefined}
          onChange={alAlternar}
        />
        Avisarme al cambiar de bloque
      </label>
      {ayuda && (
        <p id="ayuda-avisos" className="ayuda">
          {ayuda}
        </p>
      )}
    </div>
  )
}

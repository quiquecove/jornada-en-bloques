import { NOMBRES_CARGA, NOMBRES_PREFERENCIA, type Carga, type Plan, type Preferencia } from '../jornada/plan'
import { duracion } from '../jornada/horario'
import { formatearMinutos } from '../jornada/semana'
import type { Bloque, TipoBloque } from '../jornada/tipos'

interface Props {
  plan: Plan
  bloques: Bloque[]
  alCambiar: (plan: Plan) => void
}

export function PlanDelDia({ plan, bloques, alCambiar }: Props) {
  const tiempo = (tipo: TipoBloque) =>
    formatearMinutos(bloques.filter((b) => b.tipo === tipo).reduce((total, b) => total + (duracion(b) ?? 0), 0))

  return (
    <section className="plan" aria-label="Plan de hoy">
      <label>
        Hoy tengo
        <select value={plan.carga} onChange={(e) => alCambiar({ ...plan, carga: e.target.value as Carga })}>
          {Object.entries(NOMBRES_CARGA).map(([carga, nombre]) => (
            <option key={carga} value={carga}>
              {nombre}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quiero estudiar más
        <select
          value={plan.preferencia}
          onChange={(e) => alCambiar({ ...plan, preferencia: e.target.value as Preferencia })}
        >
          {Object.entries(NOMBRES_PREFERENCIA).map(([preferencia, nombre]) => (
            <option key={preferencia} value={preferencia}>
              {nombre}
            </option>
          ))}
        </select>
      </label>
      <p className="ayuda" role="status">
        Trabajo: {tiempo('TRABAJO')} · Certificación: {tiempo('CERTIFICACION')} · Homelab: {tiempo('HOMELAB')}. Mañana vuelve
        al plan normal.
      </p>
    </section>
  )
}

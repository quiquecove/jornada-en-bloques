import { duracion } from '../jornada/horario'
import { NOMBRES_CARGA, type Plan } from '../jornada/plan'
import { formatearMinutos } from '../jornada/semana'
import type { Bloque, TipoBloque } from '../jornada/tipos'
import { Segmentos } from './Segmentos'

const TIPOS: TipoBloque[] = ['TRABAJO', 'CERTIFICACION', 'HOMELAB']

interface Props {
  plan: Plan
  bloques: Bloque[]
  nombres: Record<TipoBloque, string>
  alCambiar: (plan: Plan) => void
}

export function PlanDelDia({ plan, bloques, nombres, alCambiar }: Props) {
  const minutos = (tipo: TipoBloque) =>
    bloques.filter((b) => b.tipo === tipo).reduce((total, b) => total + (duracion(b) ?? 0), 0)

  return (
    <section className="plan">
      <h2>Plan de hoy</h2>
      <Segmentos
        titulo="Trabajo que tengo"
        opciones={NOMBRES_CARGA}
        valor={plan.carga}
        alCambiar={(carga) => alCambiar({ ...plan, carga })}
      />
      <Segmentos
        titulo="Quiero estudiar más"
        opciones={{ EQUILIBRADO: 'Equilibrado', CERTIFICACION: nombres.CERTIFICACION, HOMELAB: nombres.HOMELAB }}
        valor={plan.preferencia}
        alCambiar={(preferencia) => alCambiar({ ...plan, preferencia })}
      />
      <dl className="leyenda" role="status">
        {TIPOS.map((tipo) => (
          <div key={tipo} className={tipo.toLowerCase()}>
            <dt>{nombres[tipo]}</dt>
            <dd>{formatearMinutos(minutos(tipo))}</dd>
          </div>
        ))}
      </dl>
      <p className="ayuda">Mañana vuelve al plan normal.</p>
    </section>
  )
}

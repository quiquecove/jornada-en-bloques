import { useState } from 'react'
import { DIAS_SEMANA } from '../jornada/ajustes'
import type { Datos } from '../jornada/datos'
import { diasDeSemana, totalEstudio } from '../jornada/metricas'
import { aFecha, formatearMinutos, sumarDias } from '../jornada/semana'

const SEMANAS = 16
/** Minutos desde los que empieza cada tono; el primero es «sin estudio». */
const TONOS = [0, 1, 60, 120, 180]
const LEYENDA = ['Nada', 'Menos de 1 h', '1 h', '2 h', '3 h o más']
const formato = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })
const formatoMes = new Intl.DateTimeFormat('es', { month: 'short' })

interface Props {
  datos: Datos
  hoy: string
}

export function Constancia({ datos, hoy }: Props) {
  const semanas = Array.from({ length: SEMANAS }, (_, i) => diasDeSemana(datos, sumarDias(hoy, -7 * (SEMANAS - 1 - i))))
  const pasados = semanas.flat().filter((dia) => dia.fecha <= hoy)
  const estudiados = pasados.filter((dia) => totalEstudio(dia) > 0).length
  const resumen = `${estudiados} días con estudio en las últimas ${SEMANAS} semanas`
  const [detalle, setDetalle] = useState<string | null>(null)

  return (
    <figure className="constancia">
      <figcaption>
        <h3>Constancia</h3>
      </figcaption>
      <div className="mapa" role="img" aria-label={resumen} onPointerLeave={() => setDetalle(null)}>
        <div className="nombres-dia">
          {DIAS_SEMANA.map((dia) => (
            <span key={dia}>{dia === 'Miércoles' ? 'X' : dia[0]}</span>
          ))}
        </div>
        {semanas.map((dias, i) => {
          const mes = aFecha(dias[0]!.fecha).getMonth()
          const cambiaMes = i > 0 && mes !== aFecha(semanas[i - 1]![0]!.fecha).getMonth()
          return (
            <div key={dias[0]!.fecha} className="semana">
              <span className="mes">{cambiaMes && formatoMes.format(aFecha(dias[0]!.fecha))}</span>
              {dias.map((dia) => {
                const minutos = totalEstudio(dia)
                return (
                  <span
                    key={dia.fecha}
                    className={dia.fecha > hoy ? 'dia futuro' : `dia tono-${TONOS.findLastIndex((desde) => minutos >= desde)}`}
                    onPointerEnter={() =>
                      setDetalle(
                        dia.fecha > hoy ? null : `${formato.format(aFecha(dia.fecha))}: ${formatearMinutos(minutos, 'sin estudio')}`,
                      )
                    }
                  />
                )
              })}
            </div>
          )
        })}
      </div>
      <p className="detalle" aria-hidden={detalle !== null}>
        {detalle ?? `${resumen}.`}
      </p>
      <ul className="escala">
        {LEYENDA.map((texto, i) => (
          <li key={texto}>
            <span className={`dia tono-${i}`} />
            {texto}
          </li>
        ))}
      </ul>
    </figure>
  )
}

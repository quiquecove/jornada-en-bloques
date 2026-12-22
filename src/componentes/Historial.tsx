import { useState } from 'react'
import { historialSemanal, type Datos } from '../jornada/datos'
import { resumenUrgencias } from '../jornada/urgencias'
import { aFecha, formatearMinutos, sumarDias } from '../jornada/semana'

const formatoDia = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' })
const formatoSemana = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' })

interface Props {
  datos: Datos
  hoy: string
  alVolver: () => void
}

export function Historial({ datos, hoy, alVolver }: Props) {
  const [fecha, setFecha] = useState(hoy)
  const dias = historialSemanal(datos, fecha)
  const urgencias = resumenUrgencias(datos, dias.map((dia) => dia.fecha))
  const total = (campo: 'certificacion' | 'homelab') => dias.reduce((suma, dia) => suma + dia[campo], 0)

  return (
    <section className="historial">
      <h2>Historial semanal</h2>

      <div className="acciones">
        <button type="button" onClick={() => setFecha(sumarDias(fecha, -7))}>
          Semana anterior
        </button>
        <button type="button" disabled={fecha >= hoy} onClick={() => setFecha(sumarDias(fecha, 7))}>
          Semana siguiente
        </button>
        <button type="button" onClick={alVolver}>
          Volver a hoy
        </button>
      </div>

      <table>
        <caption>{formatoSemana.formatRange(aFecha(dias[0]!.fecha), aFecha(dias[6]!.fecha))}</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Certificación</th>
            <th scope="col">Homelab</th>
          </tr>
        </thead>
        <tbody>
          {dias.map((dia) => (
            <tr key={dia.fecha} aria-current={dia.fecha === hoy ? 'date' : undefined}>
              <th scope="row">{formatoDia.format(aFecha(dia.fecha))}</th>
              <td>{formatearMinutos(dia.certificacion)}</td>
              <td>{formatearMinutos(dia.homelab)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{formatearMinutos(total('certificacion'))}</td>
            <td>{formatearMinutos(total('homelab'))}</td>
          </tr>
        </tfoot>
      </table>
      {urgencias.cantidad > 0 && (
        <p className="ayuda">
          Urgencias: {urgencias.cantidad}, {formatearMinutos(urgencias.minutos)} en total. Ya están descontadas del estudio.
        </p>
      )}
    </section>
  )
}

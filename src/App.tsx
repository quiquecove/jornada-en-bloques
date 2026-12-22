import { useMemo, useState } from 'react'
import { CambioDeBloque } from './componentes/CambioDeBloque'
import { CopiaSeguridad } from './componentes/CopiaSeguridad'
import { CuentaAtras } from './componentes/CuentaAtras'
import { EditorHorario } from './componentes/EditorHorario'
import { Historial } from './componentes/Historial'
import { InterruptorAvisos } from './componentes/InterruptorAvisos'
import { ListaBloques } from './componentes/ListaBloques'
import { PlanDelDia } from './componentes/PlanDelDia'
import { RecuperarEstudio } from './componentes/RecuperarEstudio'
import { UrgenciaEnMarcha } from './componentes/UrgenciaEnMarcha'
import { alternarHecho, cambiarBloque, cambiarPlan, guardarHorario, jornadaDe, planDe } from './jornada/datos'
import { calcularEstado, fechaLocal, segundosDelDia } from './jornada/estadoJornada'
import { useAhora } from './jornada/useAhora'
import { useAvisos } from './jornada/useAvisos'
import { useDatos } from './jornada/useDatos'
import {
  empezarUrgencia, estudioPerdido, terminarUrgencia, urgenciaActiva, type EstudioPerdido,
} from './jornada/urgencias'

export function App() {
  const ahora = useAhora()
  const hoy = fechaLocal(ahora)
  const { datos, guardar, errorAlGuardar } = useDatos()
  const plan = planDe(datos, hoy)
  const bloques = useMemo(() => jornadaDe(datos, hoy), [datos, hoy])
  const urgencia = urgenciaActiva(datos, hoy)
  const [perdido, setPerdido] = useState<EstudioPerdido | null>(null)
  const avisos = useAvisos(bloques, ahora, urgencia !== null)
  const [vista, setVista] = useState<'jornada' | 'editor' | 'historial'>('jornada')
  const volver = () => setVista('jornada')

  function terminar() {
    if (!urgencia) return
    const nuevos = terminarUrgencia(datos, ahora)
    guardar(nuevos)
    const terminada = nuevos.urgencias.find((u) => u.fecha === hoy && u.inicio === urgencia.inicio)
    setPerdido(terminada ? estudioPerdido(nuevos, terminada) : null)
  }

  // El estado se deriva de la hora en cada render; no se guarda para que no se desincronice.
  const estado = calcularEstado(bloques, ahora)

  return (
    <main>
      <h1>Jornada en bloques</h1>
      {urgencia ? (
        <UrgenciaEnMarcha segundos={Math.max(0, segundosDelDia(ahora) - urgencia.inicio)} alTerminar={terminar} />
      ) : (
        <CuentaAtras estado={estado}>
          <div className="botones">
            {estado.tipo === 'en-bloque' && (
              <CambioDeBloque
                bloque={estado.bloque}
                estudio={plan.preferencia === 'HOMELAB' ? 'HOMELAB' : 'CERTIFICACION'}
                alCambiar={(tipo) => guardar(cambiarBloque(datos, hoy, estado.bloque.id, tipo))}
              />
            )}
            {estado.tipo !== 'terminada' && (
              <button
                type="button"
                className="urgencia"
                onClick={() => {
                  setPerdido(null)
                  guardar(empezarUrgencia(datos, ahora))
                }}
              >
                Urgencia
              </button>
            )}
          </div>
        </CuentaAtras>
      )}
      {perdido && !urgencia && (
        <RecuperarEstudio
          perdido={perdido}
          alRecuperar={(bloque) => {
            guardar(cambiarBloque(datos, hoy, bloque.id, perdido.materia))
            setPerdido(null)
          }}
          alCerrar={() => setPerdido(null)}
        />
      )}
      {errorAlGuardar && (
        <p role="alert">El navegador no ha podido guardar el cambio. Exporta una copia desde el historial para no perderlo.</p>
      )}

      {vista === 'historial' && (
        <>
          <Historial datos={datos} hoy={hoy} alVolver={volver} />
          <CopiaSeguridad datos={datos} hoy={hoy} alImportar={guardar} />
        </>
      )}

      {vista === 'editor' && (
        <EditorHorario
          horario={datos.horario}
          alGuardar={(horario) => {
            guardar(guardarHorario(datos, horario))
            volver()
          }}
          alCancelar={volver}
        />
      )}

      {vista === 'jornada' && (
        <>
          <PlanDelDia
            plan={plan}
            bloques={bloques}
            alCambiar={(nuevo) => guardar(cambiarPlan(datos, hoy, nuevo))}
          />
          <div className="opciones">
            <InterruptorAvisos estado={avisos.estado} alAlternar={avisos.alternar} />
            <div className="botones">
              <button type="button" onClick={() => setVista('historial')}>
                Ver historial
              </button>
              <button type="button" onClick={() => setVista('editor')}>
                Editar horario
              </button>
            </div>
          </div>
          <ListaBloques
            bloques={bloques}
            idActual={estado.tipo === 'en-bloque' ? estado.bloque.id : null}
            alAlternarHecho={(bloque) => guardar(alternarHecho(datos, hoy, bloque))}
          />
        </>
      )}
    </main>
  )
}

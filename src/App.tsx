import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Cabecera, type Vista } from './componentes/Cabecera'
import { CambioDeBloque } from './componentes/CambioDeBloque'
import { CintaDelDia } from './componentes/CintaDelDia'
import { CopiaSeguridad } from './componentes/CopiaSeguridad'
import { CuentaAtras } from './componentes/CuentaAtras'
import { EditorHorario } from './componentes/EditorHorario'
import { ElegirDatos } from './componentes/ElegirDatos'
import { ListaBloques } from './componentes/ListaBloques'
import { MetasSemana } from './componentes/MetasSemana'
import { Metricas } from './componentes/Metricas'
import { PanelAjustes } from './componentes/PanelAjustes'
import { PlanDelDia } from './componentes/PlanDelDia'
import { RecuperarEstudio } from './componentes/RecuperarEstudio'
import { Sincronizacion } from './componentes/Sincronizacion'
import { UrgenciaEnMarcha } from './componentes/UrgenciaEnMarcha'
import { nombresDe } from './jornada/ajustes'
import { alternarHecho, cambiarAjustes, cambiarBloque, cambiarPlan, estaMovido, guardarHorario, jornadaDe, moverEnElDia, planDe, recuperarOrden } from './jornada/datos'
import { calcularEstado, fechaLocal, segundosDelDia } from './jornada/estadoJornada'
import { estudioEntre } from './jornada/metricas'
import type { Bloque } from './jornada/tipos'
import { useAhora } from './jornada/useAhora'
import { useAvisos } from './jornada/useAvisos'
import { useDatos } from './jornada/useDatos'
import {
  empezarUrgencia, estudioPerdido, terminarUrgencia, urgenciaActiva, type EstudioPerdido,
} from './jornada/urgencias'
import { useNube } from './nube/useNube'

export function App() {
  const ahora = useAhora()
  const hoy = fechaLocal(ahora)
  const { datos, guardar, errorAlGuardar } = useDatos()
  const nube = useNube(datos, guardar)
  const plan = planDe(datos, hoy)
  const bloques = useMemo(() => jornadaDe(datos, hoy), [datos, hoy])
  const urgencia = urgenciaActiva(datos, hoy)
  const [perdido, setPerdido] = useState<EstudioPerdido | null>(null)
  const avisos = useAvisos(bloques, ahora, urgencia !== null)
  const [vista, setVista] = useState<Vista>('jornada')
  const [sinGuardar, setSinGuardar] = useState(false)
  const nombres = nombresDe(datos.ajustes)
  const { apariencia, paleta, segundos } = datos.ajustes

  const irA = (nueva: Vista) => {
    if (nueva === vista) return
    if (sinGuardar && !window.confirm('Los cambios del horario no se han guardado. ¿Salir sin guardarlos?')) return
    setVista(nueva)
    window.scrollTo(0, 0)
  }

  useLayoutEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.paleta = paleta
    raiz.dataset.apariencia = apariencia
  }, [apariencia, paleta])

  const mover = (bloque: Bloque, sentido: 1 | -1) => guardar(moverEnElDia(datos, hoy, bloque.id, sentido))

  function terminar() {
    if (!urgencia) return
    const nuevos = terminarUrgencia(datos, ahora)
    guardar(nuevos)
    const terminada = nuevos.urgencias.find((u) => u.fecha === hoy && u.inicio === urgencia.inicio)
    setPerdido(terminada ? estudioPerdido(nuevos, terminada) : null)
  }

  // El estado se deriva de la hora en cada render; no se guarda para que no se desincronice.
  const estado = calcularEstado(bloques, ahora)

  const tituloPestana =
    estado.tipo === 'en-bloque' && !urgencia
      ? `${Math.ceil(estado.segundosRestantes / 60)} min, ${estado.bloque.titulo}`
      : 'Jornada en bloques'
  useEffect(() => {
    document.title = tituloPestana
  }, [tituloPestana])

  return (
    <main>
      <Cabecera vista={vista} alCambiar={irA} />
      {urgencia ? (
        <UrgenciaEnMarcha
          segundos={Math.max(0, segundosDelDia(ahora) - urgencia.inicio)}
          compacta={vista !== 'jornada'}
          alTerminar={terminar}
        />
      ) : (
        <CuentaAtras
          estado={estado}
          conSegundos={segundos}
          estudioHoy={estudioEntre(datos, hoy, hoy)}
          compacta={vista !== 'jornada'}
        >
          <div className="botones">
            {estado.tipo === 'en-bloque' && (
              <CambioDeBloque
                bloque={estado.bloque}
                estudio={plan.preferencia === 'HOMELAB' ? 'HOMELAB' : 'CERTIFICACION'}
                nombres={nombres}
                alCambiar={(tipo) => guardar(cambiarBloque(datos, hoy, estado.bloque.id, tipo))}
              />
            )}
            {estado.tipo !== 'terminada' && (
              <button
                type="button"
               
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
          nombres={nombres}
          alRecuperar={(bloque) => {
            guardar(cambiarBloque(datos, hoy, bloque.id, perdido.materia))
            setPerdido(null)
          }}
          alCerrar={() => setPerdido(null)}
        />
      )}
      {nube.enNube && <ElegirDatos aqui={datos} enNube={nube.enNube} alElegir={(cual) => void nube.elegir(cual)} />}
      {errorAlGuardar && (
        <p role="alert">El navegador no ha podido guardar el cambio. Exporta una copia desde Ajustes para no perderlo.</p>
      )}

      {vista === 'metricas' && <Metricas datos={datos} hoy={hoy} nombres={nombres} />}

      {vista === 'ajustes' && (
        <PanelAjustes
          ajustes={datos.ajustes}
          avisos={avisos}
          alCambiar={(ajustes) => guardar(cambiarAjustes(datos, ajustes))}
        >
          <Sincronizacion nube={nube} />
          <CopiaSeguridad datos={datos} hoy={hoy} alImportar={guardar} />
        </PanelAjustes>
      )}

      {vista === 'editor' && (
        <EditorHorario
          horario={datos.horario}
          nombres={nombres}
          alEditar={setSinGuardar}
          alGuardar={(horario) => {
            guardar(guardarHorario(datos, horario))
            setVista('jornada')
          }}
          alCancelar={() => setVista('jornada')}
        />
      )}

      {vista === 'jornada' && (
        <>
          <CintaDelDia bloques={bloques} segundosAhora={segundosDelDia(ahora)} alMover={mover} />
          <div className="hoy">
            <div>
              <ListaBloques
                bloques={bloques}
                idActual={estado.tipo === 'en-bloque' ? estado.bloque.id : null}
                alAlternarHecho={(bloque) => guardar(alternarHecho(datos, hoy, bloque))}
                alMover={mover}
              />
              {estaMovido(datos, hoy) && (
                <p className="orden">
                  Has cambiado el orden solo para hoy.{' '}
                  <button type="button" className="enlace" onClick={() => guardar(recuperarOrden(datos, hoy))}>
                    Volver al orden del horario
                  </button>
                </p>
              )}
            </div>
            <div className="lateral">
              <PlanDelDia
                plan={plan}
                bloques={bloques}
                nombres={nombres}
                alCambiar={(nuevo) => guardar(cambiarPlan(datos, hoy, nuevo))}
              />
              <MetasSemana datos={datos} hoy={hoy} nombres={nombres} alAjustar={() => irA('ajustes')} />
            </div>
          </div>
        </>
      )}
    </main>
  )
}

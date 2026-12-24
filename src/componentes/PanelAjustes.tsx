import { useState, type ReactNode } from 'react'
import {
  APARIENCIAS, DIAS_SEMANA, LARGO_NOMBRE, MATERIAS, META_MAXIMA, PALETAS, type Ajustes, type Materia, type Paleta,
} from '../jornada/ajustes'
import type { EstadoAvisos } from '../jornada/useAvisos'
import { InterruptorAvisos } from './InterruptorAvisos'
import { Segmentos } from './Segmentos'

interface Props {
  ajustes: Ajustes
  avisos: { estado: EstadoAvisos; alternar: () => void }
  alCambiar: (ajustes: Ajustes) => void
  children?: ReactNode
}

/** Cada cambio se aplica y se guarda al momento. */
export function PanelAjustes({ ajustes, avisos, alCambiar, children }: Props) {
  const cambiar = (cambios: Partial<Ajustes>) => alCambiar({ ...ajustes, ...cambios })

  return (
    <div className="ajustes">
      <div>
        <section>
          <h2>Aspecto</h2>
          <Segmentos
            titulo="Apariencia"
            opciones={APARIENCIAS}
            valor={ajustes.apariencia}
            alCambiar={(apariencia) => cambiar({ apariencia })}
          />
          <fieldset className="paletas">
            <legend>Colores</legend>
            {(Object.keys(PALETAS) as Paleta[]).map((paleta) => (
              <label key={paleta} data-paleta={paleta}>
                <input type="radio" name="paleta" checked={ajustes.paleta === paleta} onChange={() => cambiar({ paleta })} />
                <span className="muestra" aria-hidden="true">
                  <span className="trabajo" />
                  <span className="certificacion" />
                  <span className="homelab" />
                  <span className="daily" />
                </span>
                {PALETAS[paleta]}
              </label>
            ))}
          </fieldset>
          <label className="casilla">
            <input type="checkbox" checked={ajustes.segundos} onChange={() => cambiar({ segundos: !ajustes.segundos })} />
            Mostrar los segundos en la cuenta atrás
          </label>
        </section>

        <section>
          <h2>Avisos</h2>
          <InterruptorAvisos estado={avisos.estado} alAlternar={avisos.alternar} />
        </section>
      </div>
      <div>
        <section>
          <h2>Lo que estudias</h2>
          {MATERIAS.map((materia, i) => (
            <div key={materia} className={`materia ${materia.toLowerCase()}`}>
              <CampoNombre
                key={ajustes.nombres[materia]}
                etiqueta={`Materia ${i + 1}`}
                valor={ajustes.nombres[materia]}
                alCambiar={(nombre) => cambiar({ nombres: { ...ajustes.nombres, [materia]: nombre } })}
              />
              <CampoMeta
                minutos={ajustes.metas[materia]}
                nombre={ajustes.nombres[materia]}
                alCambiar={(minutos) => cambiar({ metas: { ...ajustes.metas, [materia]: minutos } as Record<Materia, number> })}
              />
            </div>
          ))}
          <p className="ayuda">Con 0 horas, la materia se queda sin meta. El nombre cambia también en los bloques del horario.</p>
          <label className="campo">
            Fecha del examen de {ajustes.nombres.CERTIFICACION}
            <input type="date" value={ajustes.examen ?? ''} onChange={(e) => cambiar({ examen: e.target.value || null })} />
          </label>
          <fieldset className="dias-estudio">
            <legend>Días que cuentan para la racha</legend>
            {DIAS_SEMANA.map((dia, i) => (
              <label key={dia}>
                <input
                  type="checkbox"
                  aria-label={dia}
                  checked={ajustes.diasEstudio.includes(i)}
                  onChange={() =>
                    cambiar({
                      diasEstudio: ajustes.diasEstudio.includes(i)
                        ? ajustes.diasEstudio.filter((d) => d !== i)
                        : [...ajustes.diasEstudio, i].sort(),
                    })
                  }
                />
                <span aria-hidden="true">{dia.slice(0, 3)}</span>
              </label>
            ))}
          </fieldset>
          <p className="ayuda">Los demás días suman si estudias, pero no cortan la racha si no lo haces.</p>
        </section>
        {children}
      </div>
    </div>
  )
}

interface CampoNombreProps {
  etiqueta: string
  valor: string
  alCambiar: (nombre: string) => void
}

/** Se aplica al salir del campo, para no renombrar los bloques con cada letra. */
function CampoNombre({ etiqueta, valor, alCambiar }: CampoNombreProps) {
  const [texto, setTexto] = useState(valor)
  const aplicar = () => {
    const nombre = texto.trim()
    setTexto(nombre || valor)
    if (nombre && nombre !== valor) alCambiar(nombre)
  }
  return (
    <label className="campo">
      {etiqueta}
      <input
        value={texto}
        maxLength={LARGO_NOMBRE}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={aplicar}
        onKeyDown={(e) => e.key === 'Enter' && aplicar()}
      />
    </label>
  )
}

interface CampoMetaProps {
  minutos: number
  nombre: string
  alCambiar: (minutos: number) => void
}

function CampoMeta({ minutos, nombre, alCambiar }: CampoMetaProps) {
  const [texto, setTexto] = useState(String(minutos / 60))
  return (
    <label className="campo corto">
      Horas por semana
      <input
        type="number"
        min={0}
        max={META_MAXIMA / 60}
        step={0.5}
        aria-label={`Horas por semana de ${nombre}`}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          if (e.target.value && e.target.validity.valid) alCambiar(e.target.valueAsNumber * 60)
        }}
        onBlur={() => setTexto(String(minutos / 60))}
      />
    </label>
  )
}

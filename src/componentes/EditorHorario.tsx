import { useEffect, useRef, useState, type FormEvent } from 'react'
import { errorEnHorario, horarioRecomendado } from '../jornada/datos'
import { cambiarTipo, cambiarTitulo, crearBloque, duracion, intercambiarConSiguiente } from '../jornada/horario'
import type { BloqueHorario, TipoBloque } from '../jornada/tipos'
import { useArrastre } from '../jornada/useArrastre'

/** La clave identifica la fila en React, porque los bloques nuevos no tienen id. */
type Fila = BloqueHorario & { clave: number }

interface Props {
  horario: BloqueHorario[]
  nombres: Record<TipoBloque, string>
  /** Indica si hay cambios sin guardar. */
  alEditar: (hayCambios: boolean) => void
  alGuardar: (horario: BloqueHorario[]) => void
  alCancelar: () => void
}

export function EditorHorario({ horario, nombres, alEditar, alGuardar, alCancelar }: Props) {
  const [filas, setFilas] = useState<Fila[]>(() => horario.map((bloque, clave) => ({ ...bloque, clave })))
  const [error, setError] = useState<string | null>(null)

  const inicial = useRef(filas)
  useEffect(() => {
    alEditar(filas !== inicial.current)
    return () => alEditar(false)
  }, [filas, alEditar])

  const cambiar = (clave: number, cambios: Partial<BloqueHorario>) =>
    setFilas((actuales) => actuales.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)))

  const intercambiar = (indice: number) => {
    const nuevas = intercambiarConSiguiente(filas, indice)
    if (nuevas) setFilas(nuevas)
  }
  const { lista, arrastrada, empezar } = useArrastre<Fila, HTMLOListElement>({
    filas,
    clave: (fila) => fila.clave,
    vecino: (indice, sentido) => (filas[indice + sentido] ? indice + sentido : null),
    mover: (indice, sentido) => intercambiar(sentido === 1 ? indice : indice - 1),
  })

  const anadir = () => {
    const clave = Math.max(-1, ...filas.map((f) => f.clave)) + 1
    setFilas([...filas, { ...crearBloque(filas), clave }])
  }

  function guardar(evento: FormEvent) {
    evento.preventDefault()
    const problema = errorEnHorario(filas)
    if (problema) setError(problema)
    else alGuardar(filas)
  }

  return (
    <form className="editor" onSubmit={guardar}>
      <h2>Editar horario</h2>
      <p className="ayuda">Es el horario de un día normal; el plan de hoy se aplica encima. Arrastra un bloque por ⠿ para moverlo: las horas se ajustan y cada bloque conserva su duración.</p>

      <ol className="filas" ref={lista}>
        {filas.map((fila, i) => {
          const nombre = `el bloque ${i + 1}, ${fila.titulo || 'sin título'}`
          const sePuedeSubir = intercambiarConSiguiente(filas, i - 1) !== null
          const sePuedeBajar = intercambiarConSiguiente(filas, i) !== null
          return (
          <li key={fila.clave} className={`fila ${fila.tipo.toLowerCase()}${fila.clave === arrastrada ? ' arrastrada' : ''}`}>
              {/* Con teclado se usan los botones de subir y bajar. */}
              <span className="asa" aria-hidden="true" onPointerDown={(e) => empezar(e, fila.clave)}>
                ⠿
              </span>
            <input
              className="campo-titulo"
              aria-label={`Título del bloque ${i + 1}`}
              placeholder="Título"
              value={fila.titulo}
              maxLength={80}
              required
              onChange={(e) => cambiar(fila.clave, cambiarTitulo(fila, e.target.value, nombres))}
            />
            <select
              aria-label={`Tipo del bloque ${i + 1}`}
              value={fila.tipo}
              onChange={(e) => cambiar(fila.clave, cambiarTipo(e.target.value as TipoBloque, nombres))}
            >
              {Object.entries(nombres).map(([tipo, nombre]) => (
                <option key={tipo} value={tipo}>
                  {nombre}
                </option>
              ))}
            </select>
            <input
              type="time"
              aria-label={`Inicio del bloque ${i + 1}`}
              value={fila.inicio}
              required
              onChange={(e) => cambiar(fila.clave, { inicio: e.target.value })}
            />
            <input
              type="time"
              aria-label={`Fin del bloque ${i + 1}`}
              value={fila.fin}
              required
              onChange={(e) => cambiar(fila.clave, { fin: e.target.value })}
            />
            <span className="duracion">{duracion(fila) ?? '–'} min</span>
            <button
              type="button"
              aria-label={`Subir ${nombre}`}
              disabled={!sePuedeSubir}
              onClick={() => intercambiar(i - 1)}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={`Bajar ${nombre}`}
              disabled={!sePuedeBajar}
              onClick={() => intercambiar(i)}
            >
              ↓
            </button>
            <button
              type="button"
              aria-label={`Quitar ${nombre}`}
              onClick={() => setFilas(filas.filter((f) => f.clave !== fila.clave))}
            >
              Quitar
            </button>
          </li>
          )
        })}
      </ol>

      {error && <p role="alert">{error}</p>}

      <div className="botones">
        <button type="submit" className="principal">
          Guardar
        </button>
        <button type="button" onClick={anadir}>
          Añadir bloque
        </button>
        <button
          type="button"
          onClick={() => setFilas(horarioRecomendado(horario, nombres).map((bloque, clave) => ({ ...bloque, clave })))}
        >
          Usar el recomendado
        </button>
        <button type="button" onClick={alCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

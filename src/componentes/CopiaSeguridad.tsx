import { useState, type ChangeEvent } from 'react'
import { leerDatos, type Datos } from '../jornada/datos'

interface Props {
  datos: Datos
  hoy: string
  alImportar: (datos: Datos) => void
}

export function CopiaSeguridad({ datos, hoy, alImportar }: Props) {
  const [mensaje, setMensaje] = useState<string | null>(null)

  function exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `jornada-${hoy}.json`
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const campo = evento.target
    const archivo = campo.files?.[0]
    if (!archivo) return
    try {
      const nuevos = leerDatos(await archivo.text())
      if (window.confirm('Se sustituirán el horario, el historial y los ajustes de este navegador. ¿Continuar?')) {
        alImportar(nuevos)
        setMensaje('Copia importada.')
      }
    } catch (causa) {
      setMensaje(causa instanceof SyntaxError || !(causa instanceof Error) ? 'No se ha podido leer el archivo.' : causa.message)
    } finally {
      campo.value = '' // Permite volver a elegir el mismo archivo.
    }
  }

  return (
    <section>
      <h2>Copia de seguridad</h2>
      <p className="ayuda">Los datos se guardan en este navegador. Exporta una copia para tenerla aparte o llevarla a otro equipo.</p>
      <div className="botones">
        <button type="button" onClick={exportar}>
          Exportar
        </button>
        <label className="boton">
          Importar
          <input type="file" accept="application/json,.json" onChange={importar} />
        </label>
      </div>
      {mensaje && <p role="status">{mensaje}</p>}
    </section>
  )
}

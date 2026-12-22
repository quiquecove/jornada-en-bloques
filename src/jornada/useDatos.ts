import { useEffect, useState } from 'react'
import { datosIniciales, leerDatos, type Datos } from './datos'

const CLAVE = 'jornada-en-bloques'

function cargar(): Datos {
  const texto = localStorage.getItem(CLAVE)
  if (texto === null) return datosIniciales()
  try {
    return leerDatos(texto)
  } catch {
    // Se aparta en vez de perderlo: el próximo guardado sobrescribiría la clave.
    localStorage.setItem(`${CLAVE}-dañado`, texto)
    return datosIniciales()
  }
}

/** Datos de la app, guardados en este navegador. */
export function useDatos() {
  const [datos, setDatos] = useState(cargar)
  const [errorAlGuardar, setErrorAlGuardar] = useState(false)

  // Otra pestaña ha guardado: se recogen sus cambios para no pisarlos.
  useEffect(() => {
    const alCambiar = (evento: StorageEvent) => {
      if (evento.key === CLAVE) setDatos(cargar())
    }
    window.addEventListener('storage', alCambiar)
    return () => window.removeEventListener('storage', alCambiar)
  }, [])

  function guardar(nuevos: Datos) {
    setDatos(nuevos)
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevos))
      setErrorAlGuardar(false)
    } catch {
      setErrorAlGuardar(true)
    }
  }

  return { datos, guardar, errorAlGuardar }
}

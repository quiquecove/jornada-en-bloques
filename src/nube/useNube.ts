import { useCallback, useEffect, useRef, useState } from 'react'
import { datosIniciales, leerDatos, type Datos } from '../jornada/datos'
import { decidir, huella, type Base, type Remoto } from './decidir'
import { alCambiarSesion, entrar, escuchar, hayNube, salir, subir } from './firebase'

const CLAVE_BASE = 'jornada-en-bloques-nube'
const CLAVE_DESCARTADO = 'jornada-en-bloques-descartado'
const ESPERA_AL_GUARDAR = 1500
const ESPERA_AL_REINTENTAR = 30_000

export type EstadoNube = 'no-disponible' | 'cargando' | 'fuera' | 'guardando' | 'al-dia' | 'sin-conexion' | 'elegir' | 'error'

function leerBase(uid: string): Base | null {
  try {
    const base = JSON.parse(localStorage.getItem(CLAVE_BASE) ?? 'null') as Base | null
    return base?.uid === uid ? base : null
  } catch {
    return null
  }
}

const guardarBase = (uid: string, revision: number, texto: string) =>
  localStorage.setItem(CLAVE_BASE, JSON.stringify({ uid, revision, huella: huella(texto) } satisfies Base))

function explicar(error: unknown): string {
  const codigo = error instanceof Error && 'code' in error ? String(error.code) : ''
  if (codigo === 'permission-denied') return 'Esta cuenta no tiene permiso para guardar en la nube.'
  if (codigo === 'auth/popup-blocked') return 'El navegador ha bloqueado la ventana de Google. Permítela y vuelve a probar.'
  if (codigo === 'auth/unauthorized-domain') return 'Falta autorizar esta dirección en Firebase, en Authentication > Settings.'
  return `No se ha podido usar la nube${codigo ? ` (${codigo})` : ''}. Tus datos siguen en este navegador.`
}

/** Mantiene iguales los datos de este navegador y los de la nube mientras haya sesión. */
export function useNube(datos: Datos, adoptar: (datos: Datos) => void) {
  const [estado, setEstado] = useState<EstadoNube>(hayNube ? 'cargando' : 'no-disponible')
  const [usuario, setUsuario] = useState<{ uid: string; correo: string } | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [enNube, setEnNube] = useState<Datos | null>(null)
  /** undefined hasta que responde el servidor; null si allí no hay nada. */
  const remoto = useRef<Remoto | null | undefined>(undefined)
  const subiendo = useRef(false)
  const actual = useRef({ datos, adoptar })
  actual.current = { datos, adoptar }

  const fallar = useCallback((error: unknown) => {
    const codigo = error instanceof Error && 'code' in error ? error.code : null
    if (codigo === 'unavailable') return setEstado('sin-conexion')
    setMensaje(explicar(error))
    setEstado('error')
  }, [])

  const bajar = useCallback((uid: string, { revision, texto }: Remoto) => {
    const nuevos = leerDatos(texto)
    guardarBase(uid, revision, JSON.stringify(nuevos))
    actual.current.adoptar(nuevos)
    setEstado('al-dia')
  }, [])

  const enviar = useCallback(async (uid: string, revision: number) => {
    subiendo.current = true
    setEstado('guardando')
    const texto = JSON.stringify(actual.current.datos)
    try {
      const nueva = await subir(uid, texto, revision)
      // Con null se adelantó otro equipo: su cambio llega por la escucha y se decide entonces.
      if (nueva !== null) {
        guardarBase(uid, nueva, texto)
        if ((remoto.current?.revision ?? 0) < nueva) remoto.current = { revision: nueva, texto }
      }
      return true
    } catch (error) {
      fallar(error)
      return false
    } finally {
      subiendo.current = false
    }
  }, [fallar])

  const sincronizar = useCallback(async (uid: string) => {
    // Al terminar una subida se vuelve a mirar, así que lo que llegue entretanto no se pierde.
    while (!subiendo.current && remoto.current !== undefined) {
      const texto = JSON.stringify(actual.current.datos)
      const base = leerBase(uid)
      const sinUsar = texto === JSON.stringify(datosIniciales())
      try {
        switch (decidir(base, remoto.current, texto, sinUsar)) {
          case 'nada':
            guardarBase(uid, remoto.current!.revision, texto)
            return setEstado('al-dia')
          case 'bajar':
            return bajar(uid, remoto.current!)
          case 'elegir':
            setEnNube(leerDatos(remoto.current!.texto))
            return setEstado('elegir')
          case 'subir': {
            const revision = remoto.current?.revision ?? 0
            if (!(await enviar(uid, revision))) return
            // Si otro equipo se adelantó, espera a que llegue su cambio.
            if ((remoto.current?.revision ?? 0) === revision) return
          }
        }
      } catch (error) {
        return fallar(error)
      }
    }
  }, [bajar, enviar, fallar])

  useEffect(() => {
    if (!hayNube) return
    return alCambiarSesion((sesion) => {
      setUsuario(sesion && { uid: sesion.uid, correo: sesion.email ?? '' })
      setEstado(sesion ? 'cargando' : 'fuera')
    })
  }, [])

  const uid = usuario?.uid
  useEffect(() => {
    if (!uid) return
    const dejar = escuchar(
      uid,
      (nuevo) => {
        remoto.current = nuevo
        void sincronizar(uid)
      },
      fallar,
    )
    const reintentar = () => void sincronizar(uid)
    const temporizador = setInterval(reintentar, ESPERA_AL_REINTENTAR)
    window.addEventListener('online', reintentar)
    return () => {
      dejar()
      clearInterval(temporizador)
      window.removeEventListener('online', reintentar)
      remoto.current = undefined
    }
  }, [uid, sincronizar, fallar])

  // Agrupa los cambios seguidos, como los de arrastrar un bloque.
  useEffect(() => {
    if (!uid) return
    const espera = setTimeout(() => void sincronizar(uid), ESPERA_AL_GUARDAR)
    return () => clearTimeout(espera)
  }, [datos, uid, sincronizar])

  async function elegir(cual: 'este-equipo' | 'nube') {
    if (!uid || !remoto.current) return
    const descartado = cual === 'nube' ? JSON.stringify(actual.current.datos) : remoto.current.texto
    localStorage.setItem(CLAVE_DESCARTADO, descartado)
    if (cual === 'nube') return bajar(uid, remoto.current)
    if (await enviar(uid, remoto.current.revision)) await sincronizar(uid)
  }

  return {
    estado,
    correo: usuario?.correo ?? null,
    mensaje,
    enNube: estado === 'elegir' ? enNube : null,
    elegir,
    salir: () => salir().catch(fallar),
    entrar: () => {
      setMensaje(null)
      entrar().catch((error: unknown) => {
        const cancelado = error instanceof Error && 'code' in error && /popup-closed|cancelled-popup/.test(String(error.code))
        if (cancelado) return
        setMensaje(explicar(error))
      })
    },
  }
}

export type Nube = ReturnType<typeof useNube>

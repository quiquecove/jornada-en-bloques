import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider, connectAuthEmulator, getAuth, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import {
  connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction, serverTimestamp, type DocumentSnapshot,
} from 'firebase/firestore'
import { CONFIGURACION } from './configuracion'
import type { Remoto } from './decidir'

/** Google solo deja iniciar sesión desde una web, no desde el archivo abierto con doble clic. */
export const hayNube = CONFIGURACION !== null && location.protocol.startsWith('http')

const servicios = hayNube ? iniciar() : null

function iniciar() {
  const app = initializeApp(CONFIGURACION!)
  const auth = getAuth(app)
  const bd = getFirestore(app)
  if (import.meta.env.VITE_EMULADOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(bd, '127.0.0.1', 8085)
  }
  return { auth, bd }
}

const documento = (uid: string) => doc(servicios!.bd, 'usuarios', uid)

function leer(foto: DocumentSnapshot): Remoto | null {
  if (!foto.exists()) return null
  const { revision, datos } = foto.data()
  return { revision: Number(revision), texto: String(datos) }
}

export function alCambiarSesion(avisar: (usuario: User | null) => void) {
  return onAuthStateChanged(servicios!.auth, avisar)
}

export async function entrar() {
  if (import.meta.env.VITE_EMULADOR) {
    const cuenta = JSON.stringify({ sub: 'prueba', email: 'prueba@example.com', email_verified: true })
    await signInWithCredential(servicios!.auth, GoogleAuthProvider.credential(cuenta))
    return
  }
  await signInWithPopup(servicios!.auth, new GoogleAuthProvider())
}

export const salir = () => signOut(servicios!.auth)

/** Avisa de cada cambio que confirme el servidor. */
export function escuchar(uid: string, avisar: (remoto: Remoto | null) => void, fallar: (error: unknown) => void) {
  return onSnapshot(
    documento(uid),
    // Sin este metadato, un cambio que ya estaba en la caché no avisaría al confirmarse.
    { includeMetadataChanges: true },
    (foto) => {
      // Sin conexión, la caché diría que no hay nada guardado y se sobrescribiría la nube.
      if (!foto.metadata.fromCache && !foto.metadata.hasPendingWrites) avisar(leer(foto))
    },
    fallar,
  )
}

/** Guarda si la nube sigue en la revisión esperada. Devuelve la nueva, o null si otro equipo se adelantó. */
export function subir(uid: string, texto: string, esperada: number): Promise<number | null> {
  return runTransaction(servicios!.bd, async (transaccion) => {
    const remoto = leer(await transaccion.get(documento(uid)))
    if ((remoto?.revision ?? 0) !== esperada) return null
    transaccion.set(documento(uid), { datos: texto, revision: esperada + 1, actualizado: serverTimestamp() })
    return esperada + 1
  })
}

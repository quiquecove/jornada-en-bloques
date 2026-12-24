import type { FirebaseOptions } from 'firebase/app'

/**
 * Datos públicos del proyecto de Firebase: identifican el proyecto, no dan acceso.
 * Los datos los protegen las reglas de `firestore.rules`. Con null, la app no ofrece la nube.
 */
export const CONFIGURACION: FirebaseOptions | null = import.meta.env.VITE_EMULADOR
  ? { projectId: 'demo-jornada', apiKey: 'demo' }
  : null

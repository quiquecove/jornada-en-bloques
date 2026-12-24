/** Lo último que este navegador tuvo igual que la nube. */
export interface Base {
  uid: string
  revision: number
  huella: string
}

export interface Remoto {
  revision: number
  texto: string
}

export type Decision = 'nada' | 'subir' | 'bajar' | 'elegir'

/** Resumen corto del texto (FNV-1a), para saber si ha cambiado sin guardar otra copia. */
export function huella(texto: string): string {
  let valor = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) valor = Math.imul(valor ^ texto.charCodeAt(i), 0x01000193)
  return `${texto.length}-${(valor >>> 0).toString(16)}`
}

/**
 * Qué hacer con los datos de este navegador y los de la nube. Solo hay que elegir si
 * los dos han cambiado, o si nunca se han sincronizado y aquí ya se había usado la app.
 */
export function decidir(base: Base | null, remoto: Remoto | null, local: string, localSinUsar: boolean): Decision {
  if (!remoto) return 'subir'
  if (remoto.texto === local) return 'nada'
  if (!base) return localSinUsar ? 'bajar' : 'elegir'
  if (remoto.revision === base.revision) return 'subir'
  return huella(local) === base.huella ? 'bajar' : 'elegir'
}

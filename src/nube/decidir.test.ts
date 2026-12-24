import { describe, expect, it } from 'vitest'
import { decidir, huella, type Base } from './decidir'

const base: Base = { uid: 'u', revision: 3, huella: huella('A') }
const remoto = (revision: number, texto: string) => ({ revision, texto })

describe('decidir', () => {
  it('la primera vez sube, baja si aquí no se ha usado, o pregunta', () => {
    expect(decidir(null, null, 'A', false)).toBe('subir')
    expect(decidir(null, remoto(3, 'B'), 'A', true)).toBe('bajar')
    expect(decidir(null, remoto(3, 'B'), 'A', false)).toBe('elegir')
  })

  it('no hace nada si son iguales', () => {
    expect(decidir(null, remoto(3, 'A'), 'A', false)).toBe('nada')
    expect(decidir(base, remoto(4, 'B'), 'B', false)).toBe('nada')
  })

  it('manda el único lado que ha cambiado', () => {
    expect(decidir(base, remoto(3, 'A'), 'B', false)).toBe('subir')
    expect(decidir(base, remoto(4, 'B'), 'A', false)).toBe('bajar')
  })

  it('pregunta si han cambiado los dos', () => {
    expect(decidir(base, remoto(4, 'B'), 'C', false)).toBe('elegir')
  })
})

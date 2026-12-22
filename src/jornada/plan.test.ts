import { describe, expect, it } from 'vitest'
import { datosIniciales } from './datos'
import { aplicarPlan, type Carga, type Preferencia } from './plan'

const { horario } = datosIniciales()
const LETRA = { TRABAJO: 'T', DAILY: 'D', CERTIFICACION: 'C', HOMELAB: 'H', PAUSA: '', COMIDA: '|' }

describe('aplicarPlan', () => {
  // D es la daily y | la comida; no se muestran las pausas.
  it.each<[Carga, Preferencia, string]>([
    ['POCA', 'EQUILIBRADO', 'TDTCCH|CCH'],
    ['POCA', 'CERTIFICACION', 'TDTCCC|CCC'],
    ['POCA', 'HOMELAB', 'TDTHHH|HHH'],
    ['NORMAL', 'EQUILIBRADO', 'TDTCTC|THC'],
    ['NORMAL', 'CERTIFICACION', 'TDTCTC|TCC'],
    ['NORMAL', 'HOMELAB', 'TDTHTH|THH'],
    ['MUCHA', 'EQUILIBRADO', 'TDTTTC|TCT'],
    ['MUCHA', 'CERTIFICACION', 'TDTTTC|TCT'],
    ['MUCHA', 'HOMELAB', 'TDTTTH|THT'],
  ])('%s y %s: %s', (carga, preferencia, esperado) => {
    const dia = aplicarPlan(horario, { carga, preferencia })
    expect(dia.map((b) => LETRA[b.tipo]).join('')).toBe(esperado)
    expect(dia.map((b) => [b.id, b.inicio, b.fin])).toEqual(horario.map((b) => [b.id, b.inicio, b.fin]))
  })

  it('usa el nombre que el tipo tiene en el horario', () => {
    const propio = horario.map((b) => (b.tipo === 'CERTIFICACION' ? { ...b, titulo: 'Curso' } : b))
    const dia = aplicarPlan(propio, { carga: 'POCA', preferencia: 'CERTIFICACION' })
    expect(new Set(dia.filter((b) => b.tipo === 'CERTIFICACION').map((b) => b.titulo))).toEqual(new Set(['Curso']))
  })

  it('funciona sin daily y con el horario vacío', () => {
    const sinDaily = horario.filter((b) => b.tipo !== 'DAILY')
    const dia = aplicarPlan(sinDaily, { carga: 'POCA', preferencia: 'CERTIFICACION' })
    expect(dia.map((b) => LETRA[b.tipo]).join('')).toMatch(/^TCCC/)
    expect(aplicarPlan([], { carga: 'POCA', preferencia: 'EQUILIBRADO' })).toEqual([])
  })
})

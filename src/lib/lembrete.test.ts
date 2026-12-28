import { describe, expect, it } from 'vitest'
import { gerarIcs } from './lembrete'

const url = `https://exemplo.test/${'ção,;'.repeat(20)}`
const ics = gerarIcs('08:30', url)

describe('gerarIcs', () => {
  it('usa CRLF e linhas de até 75 octetos', () => {
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    for (const l of ics.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('é diário, em hora local flutuante, com alarme', () => {
    expect(ics).toMatch(/\r\nDTSTART:\d{8}T083000\r\n/)
    expect(ics).toMatch(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/)
    expect(ics).toContain('RRULE:FREQ=DAILY')
    expect(ics).toMatch(/BEGIN:VALARM[\s\S]*TRIGGER:PT0S[\s\S]*END:VALARM/)
  })

  it('desdobrado, preserva o endereço e escapa a descrição', () => {
    const inteiro = ics.replace(/\r\n /g, '')
    expect(inteiro).toContain(`URL:${url}\r\n`)
    expect(inteiro).toContain('DESCRIPTION:Hora de virar a sua carta\\, observar e anotar.\\nhttps:')
  })

  it('recusa hora inválida', () => {
    expect(() => gerarIcs('24:00', url)).toThrow(RangeError)
  })
})

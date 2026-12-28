import { expect, test } from 'vitest'
import { podeRecarregar } from './podeRecarregar'

const base = { escondido: false, mexeu: false, desdeQueAbriu: 2000, abertura: 12000, rota: 'hoje', folhaAberta: false }

test('entra ao abrir, antes de qualquer toque', () => expect(podeRecarregar(base)).toBe(true))
test('espera se a pessoa já está usando', () => {
  expect(podeRecarregar({ ...base, mexeu: true })).toBe(false)
  expect(podeRecarregar({ ...base, desdeQueAbriu: 60000 })).toBe(false)
})
test('entra em segundo plano, mesmo depois de usar', () => expect(podeRecarregar({ ...base, mexeu: true, escondido: true })).toBe(true))
test('nunca interrompe treino nem folha aberta', () => {
  expect(podeRecarregar({ ...base, escondido: true, rota: 'treino' })).toBe(false)
  expect(podeRecarregar({ ...base, escondido: true, folhaAberta: true })).toBe(false)
})

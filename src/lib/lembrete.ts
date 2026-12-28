export function horaValida(hora: unknown): hora is string {
  return typeof hora === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
}

const escapar = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1')

// O limite da RFC 5545 é de 75 octetos, não caracteres, e não se pode partir um caractere ao meio.
function dobrar(linha: string): string {
  const codificador = new TextEncoder()
  let saida = ''
  let usados = 0
  for (const letra of linha) {
    const peso = codificador.encode(letra).length
    if (usados + peso > 75) {
      saida += '\r\n '
      usados = 1
    }
    saida += letra
    usados += peso
  }
  return saida
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')

export function gerarIcs(hora: string, url: string): string {
  if (!horaValida(hora)) throw new RangeError('Hora inválida: use HH:MM')
  const agora = new Date()
  const endereco = url.replace(/[\r\n]/g, '')
  const dia = `${agora.getFullYear()}${doisDigitos(agora.getMonth() + 1)}${doisDigitos(agora.getDate())}`
  const carimbo = agora.toISOString().replace(/[-:]|\.\d{3}/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Frequencia Nikka//Carta do dia//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // UID fixo com SEQUENCE crescente: importar de novo com outra hora atualiza o lembrete em vez de duplicar.
    'UID:carta-do-dia@frequencia-nikka',
    `SEQUENCE:${Math.floor(agora.getTime() / 60000)}`,
    `DTSTAMP:${carimbo}`,
    // Sem Z e sem TZID: hora flutuante, vale o relógio do aparelho.
    `DTSTART:${dia}T${hora.replace(':', '')}00`,
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapar('Carta do dia')}`,
    `DESCRIPTION:${escapar(`Hora de virar a sua carta, observar e anotar.\n${endereco}`)}`,
    `URL:${endereco}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapar('Sua carta do dia está esperando.')}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].map(dobrar).join('\r\n') + '\r\n'
}

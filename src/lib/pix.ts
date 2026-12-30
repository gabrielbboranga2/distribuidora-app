const tag = (key: string, v: string) => key + String(v.length).padStart(2, '0') + v
const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
export function pix(key: string, name: string, city: string, cents: number) {
  if (
    !/^[!-~]{1,77}$/.test(key) ||
    !clean(name) ||
    !clean(city) ||
    !Number.isSafeInteger(cents) ||
    cents <= 0
  )
    throw Error('Confira chave Pix, nome, cidade e valor.')
  const text =
    '000201' +
    tag('26', tag('00', 'br.gov.bcb.pix') + tag('01', key)) +
    '520400005303986' +
    tag('54', (cents / 100).toFixed(2)) +
    '5802BR' +
    tag('59', clean(name).slice(0, 25)) +
    tag('60', clean(city).slice(0, 15)) +
    tag('62', tag('05', '***')) +
    '6304'
  let crc = 65535
  for (const ch of text) {
    crc ^= ch.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 32768 ? 0x1021 : 0)) & 65535
  }
  return text + crc.toString(16).padStart(4, '0').toUpperCase()
}

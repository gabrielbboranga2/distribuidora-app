import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'
export function csv(rows: unknown[][]) {
  return (
    '\ufeff' +
    rows
      .map((row) =>
        row
          .map((v) => {
            const s = String(v ?? '')
            return (
              '"' +
              (/^[\s]*[=+@-]/.test(s) && typeof v !== 'number' ? "'" : '') +
              s.replace(/"/g, '""') +
              '"'
            )
          })
          .join(';'),
      )
      .join('\r\n')
  )
}
export async function shareSheet(name: string, rows: unknown[][]) {
  const file = new File(Paths.cache, name + '.csv')
  file.create({ overwrite: true })
  file.write(csv(rows))
  await shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Compartilhar planilha' })
}

import { useEffect } from 'react'
import { AppState } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { collection, getDocsFromServer } from '@react-native-firebase/firestore'
import { create } from 'zustand'
import { db, auth, ensure } from './firebase'
import { day } from './formatacao'
import { shareSheet } from './export'
import type { Tables } from '@/types'
const tables = [
  'clientes',
  'produtos',
  'entregas',
  'rotas',
  'entradasEstoque',
  'movimentacoesFiado',
  'fechamentos',
  'turnos',
  'eventos',
  'politica',
  'mensagens',
  'ocorrencias',
  'ajustes',
  'usuarios',
  'contatos',
  'emailsPermitidos',
] as const satisfies readonly (keyof Tables)[]
const backupState = create(() => ({ message: 'Verificando cópia diária…' }))
let running = false
function file(date: string) {
  return new File(Paths.document, 'bornelli-' + date + '.json')
}
async function snapshot() {
  const uid = auth.currentUser?.uid,
    rows: [string, string, string][] = []
  for (const name of tables) {
    ensure(uid && uid === auth.currentUser?.uid, 'A sessão mudou.')
    const docs = await getDocsFromServer(collection(db, name))
    for (const doc of docs.docs) {
      const data = JSON.stringify(doc.data(), (key, value) =>
        ['pushToken', 'chave', 'pix'].includes(key) ? undefined : value,
      )
      rows.push([name, doc.id, data])
    }
  }
  ensure(uid === auth.currentUser?.uid, 'A sessão mudou.')
  return rows
}
async function backup() {
  if (running) return
  running = true
  try {
    const today = day(),
      target = file(today)
    if (!target.exists) {
      const data = await snapshot()
      const temp = new File(Paths.document, 'bornelli-' + today + '.tmp')
      temp.create({ overwrite: true })
      temp.write(JSON.stringify({ date: today, rows: data }))
      ensure(temp.size > 0, 'Falha ao gravar arquivo.')
      temp.move(target)
    }
    backupState.setState({ message: 'Cópia local • ' + today })
  } catch {
    backupState.setState({ message: 'Cópia diária pendente. Confira conexão e espaço.' })
  } finally {
    running = false
  }
}
export function useDaily() {
  useEffect(() => {
    void backup()
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void backup()
    })
    const timer = setInterval(() => void backup(), 3600000)
    return () => {
      sub.remove()
      clearInterval(timer)
    }
  }, [])
}
export const useBackup = backupState
export async function exportAll() {
  const rows = await snapshot()
  await shareSheet('Bornelli-' + day(), [
    ['Coleção', 'Documento', 'Parte', 'Dados JSON'],
    ...rows.flatMap(([table, id, text]) =>
      Array.from({ length: Math.ceil(text.length / 24000) }, (_, i) => [
        table,
        id,
        i + 1,
        text.slice(i * 24000, (i + 1) * 24000),
      ]),
    ),
  ])
}

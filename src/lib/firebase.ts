import { getAuth } from '@react-native-firebase/auth'
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  runTransaction,
  type Transaction,
} from '@react-native-firebase/firestore'
import { useState, useEffect, useCallback } from 'react'
import type { Tables, Row } from '@/types'
export const auth = getAuth(),
  db = getFirestore()
export function checkProject() {
  const expected = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID
  if (expected && auth.app.options.projectId !== expected)
    throw new Error('O projeto Firebase do Android diverge do arquivo .env.')
}
export const email = () => auth.currentUser?.email?.toLowerCase() ?? ''
export const stamp = () => ({ criadoPor: email(), criadoEm: serverTimestamp() })
export const ref = (table: keyof Tables, id?: string) =>
  id ? doc(db, table, id) : doc(collection(db, table))
export function ensure(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
export async function read<K extends keyof Tables>(tx: Transaction, k: K, id: string) {
  const data = (await tx.get(ref(k, id))).data()
  ensure(data, 'Registro indisponível. Atualize a lista.')
  return { ...data, id } as Row<K>
}
export function transact<T>(work: (tx: Transaction) => Promise<T>) {
  return runTransaction(db, work)
}
export function useRows<K extends keyof Tables>(table: K, field?: string, value?: string) {
  const [rows, set] = useState<Row<K>[]>([]),
    [loading, load] = useState(true),
    [error, fail] = useState(''),
    [cached, cache] = useState(false),
    [attempt, retry] = useState(0)
  useEffect(() => {
    load(true)
    fail('')
    set([])
    const base = collection(db, table)
    return onSnapshot(
      field ? query(base, where(field, '==', value)) : base,
      { includeMetadataChanges: true },
      (snap) => {
        set(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Row<K>))
        cache(snap.metadata.fromCache)
        load(false)
      },
      () => {
        set([])
        load(false)
        fail('Falha ao consultar os dados. Confira o acesso e a conexão.')
      },
    )
  }, [table, field, value, attempt])
  const reload = useCallback(() => retry((n) => n + 1), [])
  return { rows, loading, error, cached, retry: reload }
}

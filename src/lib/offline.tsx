import { useEffect } from 'react'
import Storage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { create } from 'zustand'
import { Timestamp } from '@react-native-firebase/firestore'
import { auth, ensure, useRows, email } from './firebase'
import { parts, sumMap } from './calculos'
import { useSession } from '@/stores/sessaoStore'
import { Button, Line } from '@/components/BotaoGrande'
import { dispatch, report, type Sale } from '@/services/entregaService'
import type { Counts, Row } from '@/types'
type Command = { key: string; time: number; owner: string; error?: string } & (
  | { kind: 'sale'; sale: Sale }
  | { kind: 'check'; id: string; returns?: Counts; action: string; revision: number; photo: string }
)
const owner = () => auth.currentUser?.uid + '-' + useSession.getState().permit?.perfil
const prefix = () => 'bornelli.3.' + owner() + '.'
const pending = create<{ jobs: Command[]; ready: boolean; error: string }>(() => ({
  jobs: [],
  ready: false,
  error: '',
}))
let active = false
const ordered = (a: Command, b: Command) =>
  a.kind === 'check' && b.kind === 'check' && a.id === b.id
    ? a.revision - b.revision
    : a.time - b.time
export async function restore() {
  const user = owner()
  pending.setState({ jobs: [], ready: false, error: '' })
  try {
    const keys = (await Storage.getAllKeys()).filter((k) => k.startsWith(prefix()))
    const jobs = (await Storage.multiGet(keys))
      .map(([, v]) => JSON.parse(v!) as Command)
      .filter((j) => j.owner === user)
      .sort(ordered)
    if (user === owner()) pending.setState({ jobs, ready: true })
  } catch {
    pending.setState({ error: 'Não foi possível ler as pendências. Não desinstale o app.' })
  }
}
async function enqueue(job: Command) {
  ensure(pending.getState().ready && auth.currentUser, 'Aguarde a leitura dos pedidos locais.')
  await Storage.setItem(prefix() + job.key, JSON.stringify(job))
  if (job.owner === owner()) pending.setState((s) => ({ jobs: [...s.jobs, job].sort(ordered) }))
}
export async function check(id: string, returns?: Counts, action = '', revision = 0, photo = '') {
  ensure(
    !pending
      .getState()
      .jobs.some((j) => j.kind === 'check' && j.id === id && j.revision === revision),
    'Check já salvo.',
  )
  await enqueue({
    kind: 'check',
    owner: owner(),
    key: randomUUID(),
    time: Date.now(),
    id,
    returns,
    action,
    revision,
    photo,
  })
  void flush()
}
export async function sell(sale: Sale, key = randomUUID()) {
  await enqueue({ kind: 'sale', owner: owner(), time: Date.now(), sale, key })
  void flush()
  return key
}
export async function counterSale(sale: Sale, cached: boolean) {
  const key = randomUUID()
  if (cached) {
    await sell(sale, key)
    return ''
  }
  try {
    const result = await Promise.race([
      dispatch(sale, key),
      new Promise<string>((resolve) => setTimeout(() => resolve(''), 6500)),
    ])
    if (result) return result
  } catch (e) {
    if (!/unavailable|network|offline|timeout|deadline/i.test(String(e))) throw e
  }
  await sell(sale, key)
  return ''
}
export async function flush() {
  if (active || !pending.getState().ready) return
  active = true
  try {
    const blocked = new Set<string>()
    for (const j of pending.getState().jobs) {
      if (!auth.currentUser || j.owner !== owner()) break
      const local = prefix() + j.key
      if (j.kind === 'check' && blocked.has(j.id)) continue
      try {
        if (j.kind === 'check') await report(j.id, j.returns, j.action, j.revision, j.key, j.photo)
        else await dispatch(j.sale, j.key)
        await Storage.removeItem(local)
        pending.setState((s) => ({ jobs: s.jobs.filter((x) => x.key !== j.key) }))
      } catch (e) {
        if (j.kind === 'check') blocked.add(j.id)
        const error =
          e instanceof Error && !/firestore|network|offline|unavailable/i.test(e.message)
            ? e.message
            : 'Aguardando conexão ou permissão'
        pending.setState((s) => ({
          jobs: s.jobs.map((x) => (x.key === j.key ? { ...x, error } : x)),
        }))
        if (error.startsWith('Aguardando')) break
      }
    }
  } finally {
    active = false
  }
}
export function useRoutes() {
  const list = useRows('rotas', 'entregadorEmail', email()),
    jobs = pending((s) => s.jobs)
  const rows = list.rows.map((route) => {
    let r: Row<'rotas'> = { ...route }
    for (const j of jobs)
      if (j.kind === 'check' && j.owner === owner() && j.id === r.id && j.revision === r.revisao) {
        const undo = j.action === 'DESFAZER',
          done = !!j.returns && !j.action,
          n = sumMap(j.returns || {})
        r = {
          ...r,
          anterior: undo ? undefined : r.status,
          status: undo
            ? r.anterior || r.status
            : j.action
              ? 'OCORRENCIA'
              : done
                ? parts(r).DINHEIRO
                  ? 'ENTREGUE_AGUARDANDO_DINHEIRO'
                  : 'FINALIZADA'
                : 'A_CAMINHO',
          retornos: j.returns || {},
          quantidadeVaziosPegos: n,
          pegouVazio: n > 0,
          acaoEm: Timestamp.fromMillis(j.time),
          entregueEm: done ? Timestamp.fromMillis(j.time) : null,
          revisao: j.revision + 1,
          ocorrencia: undo ? '' : j.action,
        }
      }
    return r
  })
  return { ...list, rows }
}
export function Pending() {
  const { jobs, error, ready } = pending()
  useEffect(() => {
    void restore().then(flush)
    const t = setInterval(() => void flush(), 8000)
    return () => {
      clearInterval(t)
      pending.setState({ ready: false, jobs: [] })
    }
  }, [])
  if (error) return <Button title={error + ' Tentar novamente'} onPress={restore} />
  if (!ready) return <Line>Conferindo pendências…</Line>
  if (!jobs.length) return null
  const first = jobs[0]
  return (
    <Button
      kind="accent"
      title={
        jobs.length +
        ' pendente(s) • ' +
        (first.kind === 'sale' ? 'Balcão' : 'Rota') +
        ' • ' +
        (first.error || 'Sincronizando') +
        ' • Repetir'
      }
      onPress={flush}
    />
  )
}

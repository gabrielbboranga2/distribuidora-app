import { serverTimestamp } from '@react-native-firebase/firestore'
import { ref, read, transact, ensure, stamp, email } from '@/lib/firebase'
import { completed, loadSummary, difference } from '@/lib/calculos'
import type { Counts } from '@/types'
export function confirmReturn(id: string, note: string) {
  return transact(async (tx) => {
    const shift = await read(tx, 'turnos', id)
    ensure(
      shift.tipo === 'BASE' && !shift.conferido && shift.ids.length === new Set(shift.ids).size,
      'Revise esta conferência.',
    )
    const rows = await Promise.all(shift.ids.map((k) => read(tx, 'entregas', k)))
    const routes = await Promise.all(shift.ids.map((k) => read(tx, 'rotas', k)))
    ensure(
      rows.every(
        (o, i) =>
          o.entregadorEmail === shift.entregadorEmail &&
          completed(o) &&
          !o.base &&
          completed(routes[i]) &&
          routes[i].revisao === o.revisao,
      ),
      'Aguarde a sincronização ou confira entregas já fechadas.',
    )
    const expected = loadSummary(rows)
    const dif = difference(expected, shift.dados)
    for (const o of rows) {
      tx.update(ref('entregas', o.id), {
        base: id,
        ...(o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO'
          ? {
              status: 'FINALIZADA',
              dinheiroRecebidoPor: email(),
              dinheiroRecebidoEm: serverTimestamp(),
            }
          : {}),
      })
    }
    tx.update(ref('turnos', id), {
      conferido: true,
      conferidoEm: serverTimestamp(),
      conferidoPor: email(),
      diferenca: dif,
      observacao: note,
    })
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: 'BASE',
      descricao: shift.entregadorEmail + ' • ' + note,
      dados: dif,
      esperado: expected,
    })
    return dif
  })
}
export async function policy(limite: number, comissao: number) {
  return transact(async (tx) => {
    const r = ref('politica', 'rota')
    tx.set(r, { ...((await tx.get(r)).exists() ? {} : stamp()), limite, comissao }, { merge: true })
  })
}
export function describe(data: Counts, format: (key: string, n: number) => string) {
  return Object.entries(data)
    .map(([k, v]) => format(k, v))
    .join(' • ')
}

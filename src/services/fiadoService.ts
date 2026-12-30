import { transact, read, stamp, ref, ensure } from '@/lib/firebase'
import { balance } from '@/lib/calculos'
import type { Method } from '@/types'
export function payDebt(
  id: string,
  value: number,
  method: Method,
  correction?: { debit: boolean; note: string },
) {
  ensure(value > 0 && method !== 'MARCOU', 'Informe o valor recebido e a forma de pagamento.')
  ensure(!correction || correction.note.trim(), 'Explique a correção.')
  return transact(async (tx) => {
    const client = await read(tx, 'clientes', id),
      debit = correction?.debit
    ensure(client.ativo !== false, 'Cadastro inativo.')
    ensure(debit || value <= client.totalDevendoCentavos, 'Valor maior que a dívida atual.')
    tx.update(ref('clientes', id), {
      totalDevendoCentavos: balance(
        client.totalDevendoCentavos,
        debit ? value : 0,
        debit ? 0 : value,
      ),
    })
    tx.set(ref('movimentacoesFiado'), {
      ...stamp(),
      clienteId: id,
      tipo: debit ? 'DEBITO' : 'PAGAMENTO',
      valorCentavos: value,
      ...(correction
        ? { estorno: true, descricao: 'Correção • ' + correction.note }
        : { formaPagamento: method, descricao: client.nome + ' pagou conta' }),
    })
  })
}

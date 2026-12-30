import type { Item, Row, Counts, Method, Order, Credit } from '@/types'
export function balance(start: number, incoming: number, outgoing: number) {
  if (
    ![start, incoming, outgoing].every((x) => Number.isSafeInteger(x) && x >= 0) ||
    start + incoming < outgoing ||
    !Number.isSafeInteger(start + incoming)
  )
    throw new Error('Saldo insuficiente ou quantidade inválida.')
  return start + incoming - outgoing
}
export function change(total: number, paid: number) {
  return balance(paid || total, 0, total)
}
export function unit(cost: number, count: number) {
  if (count <= 0) throw new Error('Informe a quantidade.')
  return Math.round(cost / count)
}
export function itemsFor(
  products: Row<'produtos'>[],
  cart: Counts,
  special: Counts = {},
  method: Method = 'DINHEIRO',
): Item[] {
  return products
    .filter((p) => cart[p.id] > 0)
    .map((p) => {
      const price =
        special[p.id] ?? ((method === 'MARCOU' && p.precoPrazoCentavos) || p.precoCentavos)
      return {
        produtoId: p.id,
        nome: p.nome,
        quantidade: cart[p.id],
        precoUnitarioCentavos: price,
        subtotalCentavos: balance(0, price * cart[p.id], 0),
        temVasilhame: p.temVasilhame,
      }
    })
}
export const total = (items: Item[]) => items.reduce((s, i) => balance(s, i.subtotalCentavos, 0), 0)
export function cash(orders: Order[], credits: Credit[]) {
  const sales = { DINHEIRO: 0, PIX: 0, CARTAO: 0, MARCOU: 0 }
  let sold = 0,
    pending = 0
  for (const o of orders)
    if (o.status !== 'CANCELADA') {
      sales[o.formaPagamento] += o.totalCentavos
      sold += o.totalCentavos
      if (o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO') pending += o.totalCentavos
    }
  return {
    sales,
    sold,
    pending,
    received: credits.reduce(
      (s, c) => s + (c.tipo === 'PAGAMENTO' && !c.estorno ? c.valorCentavos : 0),
      0,
    ),
  }
}

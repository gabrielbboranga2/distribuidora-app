import type { Item, Row, Counts, Method, Order, Credit, Parts, RouteOrder } from '@/types'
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
    if (completed(o)) {
      const p = parts(o)
      for (const k of Object.keys(sales) as Method[]) sales[k] += p[k] ?? 0
      sold += o.totalCentavos - (p.VALE ?? 0)
      if (o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO') pending += p.DINHEIRO ?? 0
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

export const completed = (o: RouteOrder) =>
  ['FINALIZADA', 'ENTREGUE_AGUARDANDO_DINHEIRO'].includes(o.status)
export const parts = (o: RouteOrder): Parts =>
  o.pagamentos ?? { [o.formaPagamento]: o.totalCentavos }
export const pile = (id: string) => (id === 'base-2' ? 'base-1' : id)
export const pileNames: Record<string, string> = {
  'base-1': 'Galão 20L',
  'base-3': 'Galão 10L',
  'base-0': 'Botijão P13',
  'base-12': 'Botijão P45',
}
export const sumMap = (map: Counts) => Object.values(map).reduce((s, n) => balance(s, n, 0), 0)
export function adjust(map: Counts = {}, delta: Counts = {}, factor = 1) {
  const out = { ...map }
  for (const [key, v] of Object.entries(delta)) {
    const next = (out[key] ?? 0) + factor * v
    if (!Number.isSafeInteger(next) || next < 0)
      throw Error('Saldo insuficiente. Confira o estoque, os vales e as devoluções.')
    out[key] = next
  }
  return out
}
export function buildItems(
  products: Row<'produtos'>[],
  cart: Counts,
  special: Counts = {},
  later = false,
) {
  const result: Item[] = []
  for (const [key, n] of Object.entries(cart)) {
    if (!n) continue
    const [id, brand] = key.split(':')
    const p = products.find((v) => v.id === id),
      s = products.find((v) => v.id === (brand || id))
    if (!p || !s || !p.ativo || !s.ativo) throw Error('Produto indisponível. Revise o pedido.')
    const complete = id === 'base-4' || id === 'base-5'
    const group = s.grupo || pile(s.id)
    if (
      (complete && (!brand || group !== (id === 'base-4' ? 'base-1' : 'base-3'))) ||
      (!complete && brand)
    )
      throw Error('Escolha a marca do galão completo.')
    const price =
      special[key] ?? special[id] ?? ((later && p.precoPrazoCentavos) || p.precoCentavos)
    result.push({
      produtoId: id,
      estoqueId: s.id,
      opcao: key,
      pilha: s.temVasilhame ? group : '',
      completo: complete,
      nome: p.nome + (complete ? ' • ' + s.nome : ''),
      quantidade: balance(0, n, 0),
      precoUnitarioCentavos: price,
      subtotalCentavos: balance(0, n * price, 0),
      temVasilhame: s.temVasilhame && !complete,
    })
  }
  return result
}
export function inventory(items: Item[]) {
  let full: Counts = {},
    empty: Counts = {},
    returns: Counts = {}
  for (const i of items) {
    const id = i.estoqueId || i.produtoId,
      k = i.pilha || pile(id),
      q = i.quantidade
    full = adjust(full, { [id]: q })
    if (i.completo) empty = adjust(empty, { [k]: q })
    else if (i.temVasilhame) returns = adjust(returns, { [k]: q })
  }
  return { full, empty, returns }
}
export function vouchers(items: Item[], amount: number, available: Counts) {
  let left = amount
  const used: Counts = {}
  for (const i of items) {
    const k = i.opcao || i.produtoId,
      n = Math.min(i.quantidade, available[k] || 0, Math.floor(left / i.precoUnitarioCentavos))
    if (n) {
      used[k] = n
      left -= n * i.precoUnitarioCentavos
    }
  }
  if (left) used.credito = left
  adjust(available, used, -1)
  return used
}
export function denominations(cents: number) {
  const notes: Counts = {}
  for (const n of [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1]) {
    if (cents >= n) notes[n] = Math.floor(cents / n)
    cents %= n
  }
  return notes
}
export function forecast(stock: number, weekly: number, minimum: number) {
  return {
    days: weekly ? Math.ceil((stock * 7) / weekly) : Infinity,
    order: Math.max(0, weekly + minimum - stock),
  }
}
export function counted(notes: Counts) {
  return Object.entries(notes).reduce((s, [k, n]) => balance(s, n * Number(k), 0), 0)
}
export function difference(expected: Counts, actual: Counts) {
  return Object.fromEntries(
    [...new Set([...Object.keys(expected), ...Object.keys(actual)])].map((k) => [
      k,
      (actual[k] || 0) - (expected[k] || 0),
    ]),
  )
}
export function loadSummary(rows: RouteOrder[]) {
  let summary: Counts = { dinheiro: 0, cartoes: 0 }
  for (const o of rows)
    if (completed(o))
      summary = adjust(summary, {
        ...o.retornos,
        dinheiro: parts(o).DINHEIRO || 0,
        cartoes: parts(o).CARTAO ? 1 : 0,
      })
  return summary
}
export function distance(
  a: { lat?: number | null; lng?: number | null },
  b: { lat?: number | null; lng?: number | null },
) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity
  const d = Math.PI / 180
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((a.lat - b.lat) * d) / 2) ** 2 +
            Math.cos(a.lat * d) * Math.cos(b.lat * d) * Math.sin(((a.lng - b.lng) * d) / 2) ** 2,
        ),
      ),
    )
  )
}

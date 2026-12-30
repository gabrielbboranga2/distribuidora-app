import { serverTimestamp } from '@react-native-firebase/firestore'
import { email, ensure, stamp, ref, read, transact } from '@/lib/firebase'
import { itemsFor, total, balance, change } from '@/lib/calculos'
import type { Counts, Method, Item } from '@/types'
const stock = (b: boolean) => (b ? 'estoqueCheios' : 'estoqueQuantidade')
export async function dispatch(
  client: string,
  cart: Counts,
  method: Method,
  paid: number,
  driver: string,
  review: Item[],
  address: string,
) {
  const order = ref('entregas')
  return transact(async (tx) => {
    const c = await read(tx, 'clientes', client),
      p = await read(tx, 'emailsPermitidos', driver)
    ensure(p.ativo && p.perfil === 'ENTREGADOR', 'Selecione um entregador ativo.')
    const products = await Promise.all(
      Object.keys(cart)
        .filter((k) => cart[k] > 0)
        .map((k) => read(tx, 'produtos', k)),
    )
    const itens = itemsFor(products, cart, c.precosEspeciais, method),
      sum = total(itens)
    ensure(
      sum > 0 &&
        products.every((x) => x.ativo) &&
        itens.length === review.length &&
        itens.every((i) =>
          review.some(
            (j) =>
              j.produtoId === i.produtoId &&
              j.precoUnitarioCentavos === i.precoUnitarioCentavos &&
              j.quantidade === i.quantidade,
          ),
        ) &&
        address === c.endereco,
      'O pedido mudou. Confira produtos, endereço e preços novamente.',
    )
    const limites: Counts = {}
    for (const x of products) {
      const field = stock(x.temVasilhame)
      ensure(!x.controlaEstoque || x[field] >= cart[x.id], 'Estoque insuficiente de ' + x.nome)
      if (x.controlaEstoque)
        tx.update(ref('produtos', x.id), { [field]: balance(x[field], 0, cart[x.id]) })
      if (x.temVasilhame) limites[x.id] = cart[x.id]
    }
    ensure(
      Object.keys(limites).length <= 10,
      'Separe em dois pedidos com até dez tipos de vasilhame.',
    )
    const credit = method === 'MARCOU'
    const data = {
      ...stamp(),
      clienteId: client,
      clienteNome: c.nome,
      clienteEndereco: c.endereco,
      itens,
      totalCentavos: sum,
      formaPagamento: method,
      trocoParaCentavos: paid,
      trocoCentavos: change(sum, paid),
      status: 'PENDENTE',
      entregadorEmail: driver,
      entregueEm: null,
      pegouVazio: false,
      quantidadeVaziosPegos: 0,
      retornos: {},
      limites,
    }
    tx.set(order, {
      ...data,
      dinheiroRecebidoEm: null,
      dinheiroRecebidoPor: null,
      processada: false,
    })
    tx.set(ref('rotas', order.id), data)
    tx.update(ref('clientes', client), {
      quantidadePedidos: c.quantidadePedidos + 1,
      ultimoPedidoEm: serverTimestamp(),
      totalDevendoCentavos: balance(c.totalDevendoCentavos, credit ? sum : 0, 0),
    })
    if (credit)
      tx.set(ref('movimentacoesFiado', order.id), {
        ...stamp(),
        clienteId: client,
        tipo: 'DEBITO',
        valorCentavos: sum,
        entregaId: order.id,
        descricao: itens.map((i) => i.quantidade + ' × ' + i.nome).join(', '),
      })
    return order.id
  })
}
export function report(id: string, returns?: Counts) {
  return transact(async (tx) => {
    const r = await read(tx, 'rotas', id)
    ensure(
      r.entregadorEmail === email() && (r.status === 'PENDENTE' || r.status === 'A_CAMINHO'),
      'A entrega já mudou de situação.',
    )
    if (!returns) {
      tx.update(ref('rotas', id), { status: 'A_CAMINHO' })
      return
    }
    const count = Object.values(returns).reduce((a, b) => a + b, 0)
    tx.update(ref('rotas', id), {
      status: r.formaPagamento === 'DINHEIRO' ? 'ENTREGUE_AGUARDANDO_DINHEIRO' : 'FINALIZADA',
      entregueEm: serverTimestamp(),
      pegouVazio: count > 0,
      quantidadeVaziosPegos: count,
      retornos: returns,
    })
  })
}
export function reconcile(id: string) {
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id),
      r = await read(tx, 'rotas', id)
    if (o.processada || o.status === 'CANCELADA' || r.status === o.status) return
    if (r.status === 'A_CAMINHO') {
      tx.update(ref('entregas', id), { status: r.status })
      return
    }
    if (!r.entregueEm) return
    const c = await read(tx, 'clientes', o.clienteId),
      due = { ...c.vasilhamesDevendo }
    const products = await Promise.all(Object.keys(o.limites).map((k) => read(tx, 'produtos', k)))
    let count = 0
    for (const p of products) {
      const n = r.retornos[p.id] ?? 0
      ensure(Number.isInteger(n) && n >= 0 && n <= o.limites[p.id], 'Retorno inválido.')
      count += n
      due[p.id] = (due[p.id] ?? 0) + o.limites[p.id] - n
      tx.update(ref('produtos', p.id), { estoqueVazios: balance(p.estoqueVazios, n, 0) })
    }
    ensure(count === r.quantidadeVaziosPegos, 'Confira os vasilhames.')
    tx.update(ref('clientes', c.id), { vasilhamesDevendo: due })
    tx.update(ref('entregas', id), {
      status: r.status,
      entregueEm: r.entregueEm,
      processada: true,
      pegouVazio: count > 0,
      quantidadeVaziosPegos: count,
      retornos: r.retornos,
    })
  })
}
export function receive(id: string) {
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id)
    ensure(o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO', 'Esta entrega não aguarda dinheiro.')
    tx.update(ref('entregas', id), {
      status: 'FINALIZADA',
      dinheiroRecebidoEm: serverTimestamp(),
      dinheiroRecebidoPor: email(),
    })
  })
}
export function cancel(id: string, reason: string) {
  ensure(reason.trim(), 'Informe o motivo do cancelamento.')
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id),
      r = await read(tx, 'rotas', id),
      c = await read(tx, 'clientes', o.clienteId)
    ensure(
      ['A_CAMINHO', 'PENDENTE'].includes(r.status),
      'Somente entregas em aberto podem ser canceladas.',
    )
    const products = await Promise.all(o.itens.map((i) => read(tx, 'produtos', i.produtoId)))
    products.forEach((p, i) => {
      const field = stock(p.temVasilhame)
      if (p.controlaEstoque)
        tx.update(ref('produtos', p.id), { [field]: balance(p[field], o.itens[i].quantidade, 0) })
    })
    const credit = o.formaPagamento === 'MARCOU'
    ensure(
      !credit || c.totalDevendoCentavos >= o.totalCentavos,
      'Já houve pagamento. Confira o saldo antes do cancelamento.',
    )
    tx.update(ref('clientes', c.id), {
      quantidadePedidos: c.quantidadePedidos - 1,
      totalDevendoCentavos: c.totalDevendoCentavos - (credit ? o.totalCentavos : 0),
    })
    if (credit)
      tx.set(ref('movimentacoesFiado'), {
        ...stamp(),
        clienteId: c.id,
        tipo: 'PAGAMENTO',
        estorno: true,
        entregaId: id,
        valorCentavos: o.totalCentavos,
        descricao: 'Estorno • ' + reason.trim(),
      })
    tx.update(ref('entregas', id), {
      status: 'CANCELADA',
      motivoCancelamento: reason.trim(),
      canceladoPor: email(),
      canceladoEm: serverTimestamp(),
    })
    tx.update(ref('rotas', id), { status: 'CANCELADA' })
  })
}

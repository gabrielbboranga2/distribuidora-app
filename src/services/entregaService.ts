import { serverTimestamp, type Transaction } from '@react-native-firebase/firestore'
import { email, ensure, stamp, ref, read, transact } from '@/lib/firebase'
import {
  adjust,
  buildItems,
  change,
  inventory,
  parts,
  completed,
  sumMap,
  total,
  vouchers,
  balance,
  pile,
} from '@/lib/calculos'
import type { Counts, Item, Parts, Order, Row, Method } from '@/types'

export type Sale = {
  offer?: string
  discount?: number
  schedule?: string
  client: string
  cart: Counts
  payments: Parts
  paid: number
  driver: string
  review: Item[]
  address: string
  counter: boolean
  returned: boolean
  card: string
  fee: number
  pix: string
  edit?: string
  override: boolean
  defect?: boolean
}
type Movement = Pick<
  Order,
  'itens' | 'pagamentos' | 'formaPagamento' | 'usos' | 'retornos' | 'motivo'
> & { processada: boolean }
async function apply(
  tx: Transaction,
  id: string,
  c: Row<'clientes'> | undefined,
  old?: Movement,
  next?: Movement,
) {
  const stocks = new Map<string, { units: number; empty: number; bad: number }>()
  let debt = 0,
    due = { ...c?.vasilhamesDevendo },
    reserved = { ...c?.reservas },
    wallet = { ...c?.vales }
  const stock = (key: string, u: number, e: number, b = 0) => {
    const s = stocks.get(key) ?? { units: 0, empty: 0, bad: 0 }
    stocks.set(key, { units: s.units + u, empty: s.empty + e, bad: s.bad + b })
  }
  function move(m: Movement, factor: number) {
    const { full, empty, returns } = inventory(m.itens)
    for (const [k, n] of Object.entries(full)) stock(k, -factor * n, 0)
    for (const [k, n] of Object.entries(empty)) stock(k, 0, -factor * n)
    if (!m.processada) {
      reserved = adjust(reserved, m.usos, factor)
      return
    }
    wallet = adjust(wallet, m.usos, -factor)
    debt += factor * (m.pagamentos?.MARCOU ?? (m.formaPagamento === 'MARCOU' ? total(m.itens) : 0))
    let got: Counts = {}
    for (const [k, n] of Object.entries(m.retornos)) got = adjust(got, { [pile(k)]: n })
    for (const [k, n] of Object.entries(returns)) {
      const count = got[k] || 0
      ensure(count <= n, 'Devolução acima do pedido.')
      stock(
        k,
        0,
        m.motivo === 'DEFEITO' ? 0 : factor * count,
        m.motivo === 'DEFEITO' ? factor * count : 0,
      )
      due = adjust(due, { [k]: n - count }, factor)
    }
  }
  if (old) move(old, -1)
  if (next) move(next, 1)
  adjust(wallet, reserved, -1)
  const products = await Promise.all([...stocks.keys()].map((k) => read(tx, 'produtos', k)))
  for (const p of products) {
    const s = stocks.get(p.id)!,
      field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade'
    const count = p[field] + (p.controlaEstoque ? s.units : 0)
    ensure(
      count >= 0 && p.estoqueVazios + s.empty >= 0,
      'Saldo insuficiente de ' + p.nome + '. Confira também os vazios.',
    )
    tx.update(ref('produtos', p.id), {
      [field]: count,
      estoqueVazios: p.estoqueVazios + s.empty,
      avariados: (p.avariados || 0) + s.bad,
    })
  }
  if (c) {
    const remaining = c.totalDevendoCentavos + debt
    ensure(remaining >= 0, 'Parte do fiado já foi paga. Confira os recebimentos antes de estornar.')
    tx.update(ref('clientes', c.id), {
      reservas: reserved,
      vales: wallet,
      vasilhamesDevendo: due,
      totalDevendoCentavos: remaining,
      quantidadePedidos: c.quantidadePedidos + Number(!!next) - Number(!!old),
      ...(!old ? { ultimoPedidoEm: serverTimestamp() } : {}),
    })
    if (debt)
      tx.set(ref('movimentacoesFiado'), {
        ...stamp(),
        clienteId: c.id,
        entregaId: id,
        tipo: debt > 0 ? 'DEBITO' : 'PAGAMENTO',
        estorno: debt < 0,
        valorCentavos: Math.abs(debt),
        descricao:
          debt > 0
            ? next!.itens.map((i) => i.quantidade + ' × ' + i.nome).join(', ')
            : 'Estorno do pedido',
      })
  }
}
export async function dispatch(s: Sale, key?: string) {
  const dest = ref('entregas', s.edit || key)
  return transact(async (tx) => {
    if (key && !s.edit && (await tx.get(dest)).exists()) return dest.id
    if (s.schedule) {
      ensure(
        !(await tx.get(ref('eventos', 'fim-' + s.schedule))).exists(),
        'Programação desativada.',
      )
    }
    const old = s.edit ? await read(tx, 'entregas', s.edit) : undefined
    if (old) {
      const r = await read(tx, 'rotas', old.id)
      ensure(
        !s.counter && r.status === 'PENDENTE' && old.clienteId === s.client && !old.processada,
        'Pedido já saiu ou mudou de cliente.',
      )
    }
    const c = s.client ? await read(tx, 'clientes', s.client) : undefined
    ensure(
      (c && c.ativo !== false && s.address === c.endereco) || (!c && s.counter),
      'Confira o cliente e o endereço.',
    )
    if (!s.counter) {
      const p = await read(tx, 'emailsPermitidos', s.driver)
      ensure(p.ativo && p.perfil === 'ENTREGADOR', 'Selecione um entregador ativo.')
    }
    const ids = new Set(
      Object.keys(s.cart)
        .filter((k) => s.cart[k])
        .flatMap((k) => k.split(':')),
    )
    const products = await Promise.all([...ids].map((k) => read(tx, 'produtos', k)))
    const pay = s.payments,
      itens = buildItems(products, s.cart, c?.precosEspeciais, !!pay.MARCOU)
    let discount = 0
    if (s.offer && !s.defect) {
      const promo = await read(tx, 'eventos', s.offer)
      ensure(
        promo.tipo === 'OFERTA' &&
          !(await tx.get(ref('eventos', 'fim-' + s.offer))).exists() &&
          Object.entries(promo.dados || {}).every(([k, n]) => (s.cart[k] || 0) >= n),
        'Promoção indisponível.',
      )
      discount = promo.valor || 0
      ensure(discount === s.discount && discount < total(itens), 'Revise o desconto.')
    }
    const sum = s.defect ? 0 : total(itens) - discount
    ensure(
      itens.length && sum === sumMap(pay) && JSON.stringify(itens) === JSON.stringify(s.review),
      'Revise os preços e o pagamento.',
    )
    ensure(c || (!pay.MARCOU && !pay.VALE), 'Selecione um cliente.')
    ensure(
      !pay.MARCOU || !c?.limite || c.totalDevendoCentavos + pay.MARCOU <= c.limite || s.override,
      'Limite de fiado excedido.',
    )
    ensure((pay.CARTAO || 0) >= s.fee && s.fee >= 0, 'Taxa inválida.')
    const limites = inventory(itens).returns
    ensure(Object.keys(limites).length <= 10, 'Divida o pedido em até dez tipos de vasilhame.')
    ensure(!s.defect || itens.every((i) => i.temVasilhame), 'Troque apenas produtos com vasilhame.')
    const retornos = s.counter && (s.returned || s.defect) ? limites : {}
    const usos = vouchers(
      itens,
      pay.VALE || 0,
      adjust(c?.vales, adjust(c?.reservas, old?.usos, -1), -1),
    )
    const route = {
      ...(old ? { criadoEm: old.criadoEm, criadoPor: old.criadoPor } : stamp()),
      versao: 2,
      revisao: (old?.revisao || 0) + 1,
      canal: s.counter ? 'BALCAO' : 'ENTREGA',
      clienteId: s.client,
      clienteNome: c?.nome || 'Balcão',
      clienteEndereco: s.address,
      telefone: c?.telefone || '',
      numero: c?.numero || '',
      referencia: c?.referencia || '',
      lat: c?.lat ?? null,
      lng: c?.lng ?? null,
      itens,
      totalCentavos: sum,
      pagamentos: pay,
      formaPagamento: (Object.keys(pay).find((k) => k !== 'VALE' && pay[k as Method]) ||
        'DINHEIRO') as Method,
      trocoParaCentavos: s.paid,
      trocoCentavos: change(pay.DINHEIRO || 0, s.paid),
      status: s.counter ? 'FINALIZADA' : 'PENDENTE',
      entregadorEmail: s.counter ? '' : s.driver,
      entregueEm: s.counter ? serverTimestamp() : null,
      pegouVazio: sumMap(retornos) > 0,
      quantidadeVaziosPegos: sumMap(retornos),
      retornos,
      limites,
      cartao: s.card,
      pix: s.pix,
      troca: !!s.defect,
    }
    const data = {
      ...route,
      desconto: discount,
      oferta: s.offer || '',
      motivo: s.defect ? 'DEFEITO' : '',
      usos,
      taxa: s.fee,
      dinheiroRecebidoEm: null,
      dinheiroRecebidoPor: null,
      processada: s.counter,
    }
    await apply(tx, dest.id, c, old, data)
    tx.set(dest, data)
    if (!s.counter) tx.set(ref('rotas', dest.id), route)
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: old ? 'EDIÇÃO' : 'PEDIDO',
      entregaId: dest.id,
      descricao: s.defect ? 'Troca por defeito' : route.canal,
      valor: sum,
    })
    return dest.id
  })
}
export function report(
  id: string,
  returns?: Counts,
  action = '',
  expected?: number,
  command = '',
  photo = '',
) {
  return transact(async (tx) => {
    const r = await read(tx, 'rotas', id)
    if (command && r.comando === command) return
    if (expected !== undefined && expected !== (r.revisao || 0))
      throw Error('A rota mudou. Confira a situação atual.')
    ensure(r.entregadorEmail === email(), 'Outra pessoa está com a entrega.')
    const undo = action === 'DESFAZER'
    if (undo)
      ensure(
        r.anterior && r.acaoEm && Date.now() - r.acaoEm.toMillis() <= 300000,
        'O prazo para desfazer terminou.',
      )
    else ensure(r.status === 'PENDENTE' || r.status === 'A_CAMINHO', 'Entrega fora da fila.')
    const done = !action && !!returns
    ensure(!done || r.status === 'A_CAMINHO', 'Primeiro confirme a saída.')
    const n = done ? sumMap(returns!) : 0
    const status = undo
      ? r.anterior
      : action
        ? 'OCORRENCIA'
        : done
          ? parts(r).DINHEIRO
            ? 'ENTREGUE_AGUARDANDO_DINHEIRO'
            : 'FINALIZADA'
          : 'A_CAMINHO'
    tx.update(ref('rotas', id), {
      status,
      ocorrencia: undo ? '' : action,
      acaoEm: serverTimestamp(),
      comando: command,
      anterior: undo ? null : r.status,
      revisao: (r.revisao || 0) + 1,
      entregueEm: done ? serverTimestamp() : null,
      retornos: done ? returns : {},
      quantidadeVaziosPegos: n,
      pegouVazio: n > 0,
    })
    tx.set(ref('ocorrencias', command || undefined), {
      foto: photo,
      ...stamp(),
      entregadorEmail: email(),
      entregaId: id,
      texto: action || status,
    })
  })
}
export function reconcile(id: string) {
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id),
      r = await read(tx, 'rotas', id)
    if (
      o.dinheiroRecebidoEm ||
      o.status === 'CANCELADA' ||
      (o.revisao === r.revisao && o.status === r.status)
    )
      return
    const done = completed(r)
    if (o.processada !== done || done) {
      const c = await read(tx, 'clientes', o.clienteId)
      await apply(tx, id, c, o, { ...o, processada: done, retornos: r.retornos })
    }
    tx.update(ref('entregas', id), {
      processada: done,
      status: r.status,
      ocorrencia: r.ocorrencia || '',
      entregueEm: r.entregueEm,
      retornos: r.retornos,
      pegouVazio: r.pegouVazio,
      quantidadeVaziosPegos: r.quantidadeVaziosPegos,
      revisao: r.revisao || 0,
    })
  })
}
export function receive(id: string) {
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id),
      r = await read(tx, 'rotas', id)
    ensure(
      o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO' && r.status === o.status && !!parts(o).DINHEIRO,
      'Confira o dinheiro pendente.',
    )
    tx.update(ref('entregas', id), {
      status: 'FINALIZADA',
      dinheiroRecebidoEm: serverTimestamp(),
      dinheiroRecebidoPor: email(),
    })
  })
}
export function cancel(id: string, reason: string, approved = false) {
  ensure(reason.trim(), 'Informe o motivo.')
  return transact(async (tx) => {
    const o = await read(tx, 'entregas', id)
    ensure(
      o.status !== 'CANCELADA' && (!o.processada || approved),
      'Confira a situação antes de cancelar.',
    )
    if (o.canal !== 'BALCAO') {
      const r = await read(tx, 'rotas', id)
      ensure(o.dinheiroRecebidoEm || r.status === o.status, 'Aguarde a sincronização do pedido.')
    }
    const c = o.clienteId ? await read(tx, 'clientes', o.clienteId) : undefined
    ensure(!c?.unido, 'Confira a conta unificada antes de estornar.')
    await apply(tx, id, c, o)
    tx.update(ref('entregas', id), {
      status: 'CANCELADA',
      motivoCancelamento: reason.trim(),
      canceladoPor: email(),
      canceladoEm: serverTimestamp(),
    })
    if (o.canal !== 'BALCAO') tx.update(ref('rotas', id), { status: 'CANCELADA', anterior: null })
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: 'CANCELAMENTO',
      descricao: reason,
      entregaId: id,
      valor: o.totalCentavos,
    })
  })
}
export function urgent(id: string) {
  return transact(async (tx) => {
    const r = await read(tx, 'rotas', id)
    ensure(r.status === 'PENDENTE', 'Esta entrega já saiu.')
    tx.update(ref('rotas', id), { urgente: true })
    tx.update(ref('entregas', id), { urgente: true })
  })
}
export function addVoucher(id: string, key: string, n: number, amount: number, forma: Method) {
  ensure(n > 0 && amount > 0 && forma !== 'MARCOU', 'Informe o saldo e o pagamento recebido.')
  return transact(async (tx) => {
    const c = await read(tx, 'clientes', id)
    ensure(c.ativo !== false, 'Cadastro inativo.')
    tx.update(ref('clientes', id), { vales: adjust(c.vales, { [key]: n }) })
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: 'VALE',
      descricao: c.nome,
      clienteId: id,
      produtoId: key,
      quantidade: n,
      valor: balance(0, amount, 0),
      forma,
    })
  })
}

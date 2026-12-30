import { balance, unit, pile } from '@/lib/calculos'
import { day } from '@/lib/formatacao'
import { transact, read, ref, stamp, ensure } from '@/lib/firebase'
import type { Method, Count } from '@/types'
export function opening(id: string, units: number, empty: number) {
  ensure(units + empty > 0, 'Informe o saldo físico já existente.')
  return transact(async (tx) => {
    const p = await read(tx, 'produtos', id)
    ensure(
      !p.saldoInicial && !p.estoqueCheios && !p.estoqueVazios && !p.estoqueQuantidade,
      'O saldo já foi iniciado.',
    )
    const key = p.grupo || pile(id),
      shared = key === id ? p : await read(tx, 'produtos', key)
    const field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade',
      vazios = p.temVasilhame ? empty : 0
    tx.update(ref('produtos', id), {
      [field]: units,

      saldoInicial: { ...stamp(), unidades: units, vazios },
    })
    if (vazios)
      tx.update(ref('produtos', key), { estoqueVazios: balance(shared.estoqueVazios, vazios, 0) })
  })
}
export function supply(
  id: string,
  n: number,
  out: number,
  cost: number,
  method: Method,
  supplier: string,
  note: string,
  validade = '',
  vencimento = '',
) {
  for (const d of [validade, vencimento])
    if (d)
      ensure(
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
          Number.isFinite(Date.parse(d)) &&
          new Date(d).toISOString().slice(0, 10) === d,
        'Use data válida AAAA-MM-DD.',
      )
  ensure(n > 0 && cost > 0 && supplier.trim(), 'Informe quantidade, valor pago e fornecedor.')
  return transact(async (tx) => {
    const p = await read(tx, 'produtos', id)
    ensure(p.ativo && p.controlaEstoque, 'Produto indisponível.')
    const key = p.grupo || pile(id),
      shared = key === id ? p : await read(tx, 'produtos', key)
    const field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade',
      vaziosForam = p.temVasilhame ? out : 0
    ensure(shared.estoqueVazios >= vaziosForam, 'Não há tantos vazios no estoque.')
    tx.update(ref('produtos', id), {
      [field]: balance(p[field], n, 0),
      ...(!p.saldoInicial
        ? { saldoInicial: { ...stamp(), unidades: p[field], vazios: p.estoqueVazios } }
        : {}),
    })
    if (vaziosForam)
      tx.update(ref('produtos', key), {
        estoqueVazios: balance(shared.estoqueVazios, 0, vaziosForam),
      })
    tx.set(ref('entradasEstoque'), {
      ...stamp(),
      produtoId: id,
      nomeProduto: p.nome,
      cheiosEntraram: p.temVasilhame ? n : 0,
      quantidadeEntrou: p.temVasilhame ? 0 : n,
      vaziosForam,
      valorPagoCentavos: cost,
      custoUnitarioCentavos: unit(cost, n),
      formaPagamentoCompra: method,
      validade,
      vencimento,
      boleto: !!vencimento,
      fornecedor: supplier.trim(),
      observacao: note,
    })
  })
}
export function closeStock(contagens: Count[]) {
  const data = day()
  return transact(async (tx) => {
    const r = ref('fechamentos', data)
    ensure(!(await tx.get(r)).exists(), 'Hoje já houve fechamento.')
    for (const count of contagens) {
      const p = await read(tx, 'produtos', count.produtoId)
      ensure(
        count.cheiosEsperados === (p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade) &&
          count.vaziosEsperados === p.estoqueVazios,
        'O estoque mudou. Confira a contagem novamente.',
      )
    }
    tx.set(r, { ...stamp(), data, contagens })
  })
}

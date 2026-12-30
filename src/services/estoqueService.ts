import { balance, unit } from '@/lib/calculos'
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
    const field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade',
      vazios = p.temVasilhame ? empty : 0
    tx.update(ref('produtos', id), {
      [field]: units,
      estoqueVazios: vazios,
      saldoInicial: { ...stamp(), unidades: units, vazios },
    })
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
) {
  ensure(n > 0 && cost > 0 && supplier.trim(), 'Informe quantidade, valor pago e fornecedor.')
  return transact(async (tx) => {
    const p = await read(tx, 'produtos', id)
    ensure(p.ativo && p.controlaEstoque, 'Produto indisponível.')
    const field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade',
      vaziosForam = p.temVasilhame ? out : 0
    ensure(p.estoqueVazios >= vaziosForam, 'Não há tantos vazios no estoque.')
    tx.update(ref('produtos', id), {
      [field]: balance(p[field], n, 0),
      ...(!p.saldoInicial
        ? { saldoInicial: { ...stamp(), unidades: p[field], vazios: p.estoqueVazios } }
        : {}),
      estoqueVazios: balance(p.estoqueVazios, 0, vaziosForam),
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

import { seedProducts } from '@/constants/produtosIniciais'
import { transact, stamp, ensure, ref } from '@/lib/firebase'
const initial = () => ({
  ...stamp(),
  ativo: true,
  controlaEstoque: true,
  estoqueCheios: 0,
  estoqueVazios: 0,
  estoqueQuantidade: 0,
})
export function seed() {
  return transact(async (tx) => {
    const refs = seedProducts.map((_, i) => ref('produtos', 'base-' + i))
    const prev = await Promise.all(refs.map((r) => tx.get(r)))
    seedProducts.forEach(
      ([nome, precoCentavos, temVasilhame = false, precoPrazoCentavos = 0], ordemExibicao) => {
        if (!prev[ordemExibicao].exists())
          tx.set(refs[ordemExibicao], {
            ...initial(),
            nome,
            precoCentavos,
            temVasilhame,
            precoPrazoCentavos,
            ordemExibicao,
          })
      },
    )
  })
}
export function price(
  nome: string,
  precoCentavos: number,
  precoPrazoCentavos: number,
  temVasilhame: boolean,
  id?: string,
  grupo = '',
) {
  ensure(nome.trim() && precoCentavos > 0, 'Informe o produto e o preço.')
  return transact(async (tx) => {
    const r = ref('produtos', id),
      data = { nome: nome.trim(), precoCentavos, precoPrazoCentavos }
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: 'PREÇO',
      produtoId: r.id,
      descricao: nome,
      valor: precoCentavos,
      prazo: precoPrazoCentavos,
    })
    if (id) tx.update(r, data)
    else tx.set(r, { ...initial(), ...data, grupo, temVasilhame, ordemExibicao: Date.now() })
  })
}
export function toggle(id: string, ativo: boolean) {
  return transact(async (tx) => {
    tx.update(ref('produtos', id), { ativo })
  })
}

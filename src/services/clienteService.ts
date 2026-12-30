import { normalize } from '@/lib/formatacao'
import { ensure, ref, stamp, transact } from '@/lib/firebase'
import type { Client } from '@/types'
export function saveClient(
  input: Pick<
    Client,
    'nome' | 'endereco' | 'telefone' | 'observacao' | 'avisoEspecial' | 'precosEspeciais'
  >,
  id?: string,
) {
  ensure(input.nome.trim() && input.endereco.trim(), 'Preencha o nome e o endereço.')
  const r = ref('clientes', id)
  return transact(async (tx) => {
    const data = { ...input, nomeBusca: normalize(input.nome) }
    if (id) tx.update(r, data)
    else
      tx.set(r, {
        ...stamp(),
        ...data,
        vasilhamesDevendo: {},
        totalDevendoCentavos: 0,
        ultimoPedidoEm: null,
        quantidadePedidos: 0,
      })
    return r.id
  })
}

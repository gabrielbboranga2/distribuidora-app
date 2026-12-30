import { normalize } from '@/lib/formatacao'
import { ensure, ref, stamp, transact, read } from '@/lib/firebase'
import type { Client, Row } from '@/types'

import { adjust, sumMap } from '@/lib/calculos'
export function saveClient(
  input: Pick<
    Client,
    'nome' | 'endereco' | 'telefone' | 'observacao' | 'avisoEspecial' | 'precosEspeciais'
  >,
  id?: string,
) {
  ensure(input.nome.trim(), 'Informe o nome ou apelido.')
  const r = ref('clientes', id)
  return transact(async (tx) => {
    const data = { ...input, nomeBusca: normalize(input.nome) }
    if (id) {
      const old = await read(tx, 'clientes', id)
      ensure(old.ativo !== false, 'Cadastro inativo.')
      tx.update(r, data)
      if (JSON.stringify(input.precosEspeciais) !== JSON.stringify(old.precosEspeciais))
        tx.set(ref('eventos'), {
          ...stamp(),
          tipo: 'PREÇO ESPECIAL',
          clienteId: id,
          descricao: input.nome,
          dados: input.precosEspeciais,
          anterior: old.precosEspeciais,
        })
    } else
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
export function merge(id: string, source: string, orders: Row<'entregas'>[]) {
  ensure(
    !orders.some(
      (o) => o.clienteId === source && o.status !== 'CANCELADA' && o.status !== 'FINALIZADA',
    ),
    'Conclua as entregas antes de unir.',
  )
  return transact(async (tx) => {
    const a = await read(tx, 'clientes', id),
      b = await read(tx, 'clientes', source)
    ensure(
      id !== source && a.ativo !== false && b.ativo !== false && !sumMap(b.reservas || {}),
      'Confira os cadastros e reservas.',
    )
    tx.update(ref('clientes', id), {
      historico: [...(a.historico || []), source, ...(b.historico || [])],
      totalDevendoCentavos: a.totalDevendoCentavos + b.totalDevendoCentavos,
      quantidadePedidos: a.quantidadePedidos + b.quantidadePedidos,
      vales: adjust(a.vales, b.vales),
      vasilhamesDevendo: adjust(a.vasilhamesDevendo, b.vasilhamesDevendo),
      precosEspeciais: { ...b.precosEspeciais, ...a.precosEspeciais },
    })
    tx.update(ref('clientes', source), {
      ativo: false,
      unido: id,
      totalDevendoCentavos: 0,
      vasilhamesDevendo: {},
      vales: {},
    })
    tx.set(ref('eventos'), {
      ...stamp(),
      tipo: 'UNIÃO',
      clienteId: id,
      descricao: source,
      anterior: b,
    })
  })
}

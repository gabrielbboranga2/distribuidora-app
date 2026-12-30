import { useRows } from '@/lib/firebase'
import { Card, Field, Button, Line } from './BotaoGrande'
import { useCart, reset } from '@/features/entregas/cart'
import { router } from 'expo-router'
import { useState } from 'react'
import { normalize } from '@/lib/formatacao'
import { Editor } from '@/features/clientes/Editor'
import type { Row } from '@/types'
export default function Search({
  rows,
  select,
}: {
  rows: Row<'clientes'>[]
  select: (id: string) => void
}) {
  const [term, set] = useState(''),
    [open, show] = useState(false)
  const orders = useRows('entregas')
  const matches = rows
    .filter(
      (r) =>
        r.ativo !== false &&
        normalize([r.nome, r.apelido, r.endereco, r.telefone].join(' ')).includes(normalize(term)),
    )
    .sort(
      (a, b) =>
        Number(!!b.favorito) - Number(!!a.favorito) ||
        (b.ultimoPedidoEm?.toMillis() ?? 0) - (a.ultimoPedidoEm?.toMillis() ?? 0) ||
        b.quantidadePedidos - a.quantidadePedidos,
    )
  return (
    <>
      <Field label="Nome, apelido, rua ou telefone" value={term} onChangeText={set} />
      <Button title={open ? 'Fechar cadastro' : '+ Novo cliente'} onPress={() => show(!open)} />
      {open && (
        <Editor
          done={(id) => {
            show(false)
            select(id)
          }}
        />
      )}
      {!matches.length && <Line>Nenhum cliente encontrado. Cadastre acima.</Line>}
      {matches.map((r) => {
        const last = orders.rows
          .filter((o) => o.clienteId === r.id && o.status !== 'CANCELADA')
          .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)[0]
        return (
          <Card key={r.id}>
            <Button
              kind="light"
              key={r.id}
              title={r.nome + '\n' + r.endereco}
              onPress={() => select(r.id)}
            />
            {last && (
              <Button
                title="Repetir último pedido"
                onPress={() => {
                  reset(useCart.getState().counter)
                  useCart.setState({
                    client: r.id,
                    cart: Object.fromEntries(
                      last.itens.map((i) => [i.opcao || i.produtoId, i.quantidade]),
                    ),
                  })
                  router.push('/(admin)/nova-entrega/pagamento')
                }}
              />
            )}
          </Card>
        )
      })}
    </>
  )
}

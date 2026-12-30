import { useState } from 'react'
import { Field, Button, Line } from './BotaoGrande'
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
  const matches = rows
    .filter((r) => r.nomeBusca.includes(normalize(term)))
    .sort(
      (a, b) =>
        (b.ultimoPedidoEm?.toMillis() ?? 0) - (a.ultimoPedidoEm?.toMillis() ?? 0) ||
        b.quantidadePedidos - a.quantidadePedidos,
    )
  return (
    <>
      <Field label="Buscar por nome" value={term} onChangeText={set} />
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
      {matches.map((r) => (
        <Button
          kind="light"
          key={r.id}
          title={r.nome + '\n' + r.endereco}
          onPress={() => select(r.id)}
        />
      ))}
    </>
  )
}

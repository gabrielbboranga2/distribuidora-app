import { useState } from 'react'
import { Card, Button, Field, Line } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { saveClient } from '@/services/clienteService'
import type { Row } from '@/types'
const titles = {
  nome: 'Nome',
  endereco: 'Endereço completo',
  telefone: 'Telefone',
  observacao: 'Observação',
  avisoEspecial: 'Aviso especial',
}
export function Editor({
  client,
  products = [],
  done,
}: {
  client?: Row<'clientes'>
  products?: Row<'produtos'>[]
  done: (id: string) => void
}) {
  const [data, set] = useState({
    nome: client?.nome ?? '',
    endereco: client?.endereco ?? '',
    telefone: client?.telefone ?? '',
    observacao: client?.observacao ?? '',
    avisoEspecial: client?.avisoEspecial ?? '',
    precosEspeciais: client?.precosEspeciais ?? {},
  })
  return (
    <Card>
      {(Object.keys(titles) as (keyof typeof titles)[]).map((k) => (
        <Field
          key={k}
          label={titles[k]}
          value={data[k]}
          onChangeText={(v) => set({ ...data, [k]: v })}
        />
      ))}
      {!!products.length && <Line bold>Preços especiais • zero remove o desconto</Line>}
      {products.map((p) => (
        <Amount
          key={p.id}
          label={p.nome}
          value={data.precosEspeciais[p.id]}
          onChange={(v) => {
            const map = { ...data.precosEspeciais }
            if (v) map[p.id] = v
            else delete map[p.id]
            set({ ...data, precosEspeciais: map })
          }}
        />
      ))}
      <Button
        title="Salvar cliente"
        confirm={client ? 'Atualizar cadastro e condições comerciais?' : undefined}
        onPress={async () => done(await saveClient(data, client?.id))}
      />
    </Card>
  )
}

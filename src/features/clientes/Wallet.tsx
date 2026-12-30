import { useState } from 'react'
import { Button, Card, Line, Choice } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { addVoucher } from '@/services/entregaService'
import { money, labels } from '@/lib/formatacao'
import type { Row, Method } from '@/types'
export function Wallet({
  client,
  products,
}: {
  client: Row<'clientes'>
  products: Row<'produtos'>[]
}) {
  const [open, show] = useState(false),
    [key, choose] = useState('credito'),
    [n, set] = useState(0),
    [value, pay] = useState(0),
    [method, type] = useState<Method>('PIX')
  return (
    <Card>
      <Line bold>Vales</Line>
      {Object.entries(client.vales || {}).map(([k, v]) => (
        <Line key={k}>
          {products.find((p) => p.id === k)?.nome || 'Crédito'} • {k === 'credito' ? money(v) : v} •
          reservado {k === 'credito' ? money(client.reservas?.[k] || 0) : client.reservas?.[k] || 0}
        </Line>
      ))}
      <Button kind="light" title={open ? 'Fechar' : 'Adicionar vale'} onPress={() => show(!open)} />
      {open && (
        <>
          <Choice
            values={[
              'credito',
              ...products
                .filter((p) => p.ativo && !['base-4', 'base-5'].includes(p.id))
                .map((p) => p.id),
            ]}
            value={key}
            onChange={(k) => {
              choose(k)
              set(0)
            }}
            labels={{
              credito: 'Crédito',
              ...Object.fromEntries(products.map((p) => [p.id, p.nome])),
            }}
          />
          <Amount
            label={key === 'credito' ? 'Crédito' : 'Quantidade'}
            quantity={key !== 'credito'}
            value={n}
            onChange={set}
          />
          <Amount label="Quanto pagou" value={value} onChange={pay} />
          <Choice
            values={['DINHEIRO', 'PIX', 'CARTAO'] as const}
            labels={labels}
            value={method}
            onChange={type}
          />
          <Button
            title="Registrar vale"
            confirm={'Recebeu ' + money(value) + '?'}
            onPress={async () => {
              await addVoucher(client.id, key, n, value, method)
              show(false)
              set(0)
              pay(0)
            }}
          />
        </>
      )}
    </Card>
  )
}

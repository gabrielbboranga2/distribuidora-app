import { useState } from 'react'
import { router } from 'expo-router'
import { Page, Button, Line, Card, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Day from '@/features/caixa/Day'
import { useRows } from '@/lib/firebase'
import { cash } from '@/lib/calculos'
import { day, money, labels } from '@/lib/formatacao'
import { methods } from '@/types'
export default function Cash() {
  const [offset, set] = useState(0),
    orders = useRows('entregas'),
    credits = useRows('movimentacoesFiado'),
    date = day(undefined, offset)
  const sales = orders.rows.filter((o) => day(o.criadoEm) === date),
    payments = credits.rows.filter(
      (m) => m.tipo === 'PAGAMENTO' && !m.estorno && day(m.criadoEm) === date,
    ),
    summary = cash(sales, payments)
  return (
    <Page title="Caixa do dia" sources={[orders, credits]}>
      <Day offset={offset} select={set} />
      <Card>
        <Line bold size={24}>
          Vendido {money(summary.sold)}
        </Line>
        {methods.map((k) => (
          <Row key={k}>
            <Line>{labels[k]}</Line>
            <Line bold>{money(summary.sales[k])}</Line>
          </Row>
        ))}
      </Card>
      <Card>
        <Line bold>Contas recebidas • {money(summary.received)}</Line>
        {payments.map((m) => (
          <Line key={m.id}>
            {m.descricao} • {money(m.valorCentavos)} •{' '}
            {m.formaPagamento && labels[m.formaPagamento]}
          </Line>
        ))}
      </Card>
      <Line bold size={24}>
        Com entregadores {money(summary.pending)}
      </Line>
      {!summary.pending && <Empty text="Sem dinheiro pendente nesta data." />}
      {sales
        .filter((o) => o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO')
        .map((o) => (
          <Button
            key={o.id}
            title={o.clienteNome + ' • ' + money(o.totalCentavos)}
            onPress={() => router.push('/(admin)/entrega/' + o.id)}
          />
        ))}
    </Page>
  )
}

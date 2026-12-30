import { Drawer } from '@/features/caixa/Drawer'
import { useState } from 'react'
import { router } from 'expo-router'
import { Page, Button, Line, Card, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Day from '@/features/caixa/Day'
import { useRows } from '@/lib/firebase'
import { cash, parts, completed } from '@/lib/calculos'
import { day, money, labels } from '@/lib/formatacao'
import { methods } from '@/types'
export default function Cash() {
  const [offset, set] = useState(0),
    orders = useRows('entregas'),
    events = useRows('eventos'),
    credits = useRows('movimentacoesFiado'),
    date = day(undefined, offset)
  const sales = orders.rows.filter((o) => completed(o) && day(o.entregueEm ?? o.criadoEm) === date),
    payments = credits.rows.filter(
      (m) => m.tipo === 'PAGAMENTO' && !m.estorno && day(m.criadoEm) === date,
    ),
    summary = cash(sales, payments)
  return (
    <Page title="Caixa do dia" sources={[orders, credits, events]}>
      <Day offset={offset} select={set} />
      <Drawer date={date} orders={orders.rows} events={events.rows} payments={payments} />
      <Button
        title="Relatórios, cobrança e auditoria"
        kind="light"
        onPress={() => router.push('/(admin)/relatorios')}
      />
      <Card>
        <Line bold size={24}>
          Vendido {money(summary.sold)}
        </Line>
        <Line>
          Balcão{' '}
          {money(
            sales
              .filter((o) => o.canal === 'BALCAO')
              .reduce((s, o) => s + o.totalCentavos - (parts(o).VALE || 0), 0),
          )}
        </Line>
        <Line>
          Entrega{' '}
          {money(
            sales
              .filter((o) => o.canal !== 'BALCAO')
              .reduce((s, o) => s + o.totalCentavos - (parts(o).VALE || 0), 0),
          )}
        </Line>
        <Line>
          Entregue em vale • já recebido{' '}
          {money(sales.reduce((s, o) => s + (parts(o).VALE || 0), 0))}
        </Line>
        <Line>
          Venda de vales{' '}
          {money(
            events.rows
              .filter((e) => e.tipo === 'VALE' && day(e.criadoEm) === date)
              .reduce((s, e) => s + (e.valor || 0), 0),
          )}
        </Line>
        <Line>
          Cartão líquido{' '}
          {money(summary.sales.CARTAO - sales.reduce((s, o) => s + (o.taxa || 0), 0))}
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
            title={o.clienteNome + ' • ' + money(parts(o).DINHEIRO || 0)}
            onPress={() => router.push('/(admin)/entrega/' + o.id)}
          />
        ))}
    </Page>
  )
}

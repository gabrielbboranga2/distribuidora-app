import { useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Page, Button, Card, Line } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import { Editor } from '@/features/clientes/Editor'
import Payment from '@/features/fiado/Payment'
import { useRows } from '@/lib/firebase'
import { money, dateLabel, labels } from '@/lib/formatacao'
export default function Client() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    clients = useRows('clientes'),
    products = useRows('produtos'),
    credits = useRows('movimentacoesFiado', 'clienteId', id),
    orders = useRows('entregas', 'clienteId', id),
    [edit, show] = useState(false)
  const r = clients.rows.find((x) => x.id === id)
  return (
    <Page title={r?.nome ?? 'Cliente'} sources={[clients, products, credits, orders]}>
      {r ? (
        <>
          <Line>
            {r.endereco} • {r.telefone}
          </Line>
          <Line>{r.avisoEspecial || r.observacao}</Line>
          <Button
            kind="light"
            title={edit ? 'Fechar edição' : 'Editar cliente e preços'}
            onPress={() => show(!edit)}
          />
          {edit && <Editor client={r} products={products.rows} done={() => show(false)} />}
          <Line bold size={24}>
            Deve {money(r.totalDevendoCentavos)}
          </Line>
          {Object.entries(r.vasilhamesDevendo).map(([key, n]) => (
            <Line key={key}>
              {products.rows.find((p) => p.id === key)?.nome} • {n} vazios a devolver
            </Line>
          ))}
          <Payment id={id} />
          <Line bold>Conta</Line>
          {!credits.rows.length && <Empty />}
          {[...credits.rows]
            .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
            .map((m) => (
              <Card key={m.id}>
                <Line>
                  {dateLabel(m.criadoEm)} • {m.tipo === 'DEBITO' ? '+' : '−'}{' '}
                  {money(m.valorCentavos)}
                </Line>
                <Line>{m.descricao}</Line>
              </Card>
            ))}
          <Line bold>Pedidos</Line>
          {orders.rows.map((o) => (
            <Line key={o.id}>
              {dateLabel(o.criadoEm)} •{' '}
              {o.itens.map((i) => i.quantidade + ' × ' + i.nome).join(', ')} •{' '}
              {money(o.totalCentavos)} • {labels[o.status]}
            </Line>
          ))}
        </>
      ) : (
        <Empty />
      )}
    </Page>
  )
}

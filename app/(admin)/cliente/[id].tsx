import { Wallet } from '@/features/clientes/Wallet'
import { merge } from '@/services/clienteService'
import { pileNames } from '@/lib/calculos'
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
    credits = useRows('movimentacoesFiado'),
    orders = useRows('entregas'),
    [edit, show] = useState(false)
  const r = clients.rows.find((x) => x.id === id)
  const ids = [id, ...(r?.historico || [])]
  const history = orders.rows
      .filter((o) => ids.includes(o.clienteId))
      .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds),
    ledger = credits.rows.filter((m) => ids.includes(m.clienteId))
  return (
    <Page title={r?.nome ?? 'Cliente'} sources={[clients, products, credits, orders]}>
      {r ? (
        <>
          <Line>
            {r.endereco} • {r.telefone}
          </Line>
          <Line>
            {r.avisoEspecial} {r.observacao}
          </Line>
          <Line>
            {r.quantidadePedidos} pedidos • último{' '}
            {history.length ? dateLabel(history[0].criadoEm) : 'nenhum'}
          </Line>
          <Line>Limite {r.limite ? money(r.limite) : 'livre'}</Line>
          {Object.entries(r.precosEspeciais).map(([k, v]) => (
            <Line key={k}>
              {products.rows.find((p) => p.id === k)?.nome} • {money(v)}
            </Line>
          ))}
          <Wallet client={r} products={products.rows} />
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
              {pileNames[key] || products.rows.find((p) => p.id === key)?.nome} • {n} vazios a
              devolver
            </Line>
          ))}
          {edit &&
            clients.rows
              .filter((x) => x.id !== id && x.ativo !== false)
              .map((x) => (
                <Button
                  kind="light"
                  key={x.id}
                  title={'Unir ' + x.nome + ' a este cadastro'}
                  confirm={
                    'Transferir os saldos e vincular o histórico de ' +
                    x.nome +
                    ' a ' +
                    r.nome +
                    '?'
                  }
                  onPress={() => merge(id, x.id, orders.rows)}
                />
              ))}
          <Payment id={id} />
          <Line bold>Conta</Line>
          {!ledger.length && <Empty />}
          {[...ledger]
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
          {history.map((o) => (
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

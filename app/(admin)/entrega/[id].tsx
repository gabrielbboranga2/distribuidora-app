import { router, useLocalSearchParams } from 'expo-router'
import { useCart } from '@/features/entregas/cart'
import { Chat } from '@/features/entregas/Chat'
import { Photo } from '@/components/Photo'
import { usePin } from '@/features/auth/Pin'
import { whatsapp } from '@/components/IrAoDestino'
import { parts } from '@/lib/calculos'
import { useState } from 'react'
import { Alert } from 'react-native'
import { Page, Button, Line, Field } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRows } from '@/lib/firebase'
import { labels, dateLabel, money } from '@/lib/formatacao'
import { receive, cancel, urgent } from '@/services/entregaService'
import { notify } from '@/lib/notificacoes'
export default function Detail() {
  const pin = usePin()
  const { id } = useLocalSearchParams(),
    proof = useRows('ocorrencias', 'entregaId', String(id)),
    list = useRows('entregas'),
    o = list.rows.find((r) => r.id === id),
    [reason, set] = useState('')
  return (
    <Page title="Conferência" sources={[list]}>
      {o ? (
        <Ticket order={o}>
          <Line bold>{labels[o.status]}</Line>
          <Line>{o.entregadorEmail}</Line>
          {o.entregueEm && (
            <Line>
              {dateLabel(o.entregueEm)} • {o.quantidadeVaziosPegos} vazios recolhidos
            </Line>
          )}
          {o.dinheiroRecebidoEm && (
            <Line>
              Recebido por {o.dinheiroRecebidoPor} em {dateLabel(o.dinheiroRecebidoEm)}
            </Line>
          )}
          <Line>{o.motivoCancelamento}</Line>
          {o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO' && (
            <Button
              title="Recebi o dinheiro do entregador"
              confirm={'Recebeu ' + money(parts(o).DINHEIRO || 0) + '?'}
              onPress={() => receive(o.id)}
            />
          )}
          <Line>{o.ocorrencia}</Line>
          {proof.rows
            .filter((e) => e.foto)
            .map((e) => (
              <Photo key={e.id} value={e.foto!} />
            ))}
          {!!o.entregadorEmail && <Chat admin driver={o.entregadorEmail} id={o.id} />}
          {o.status === 'PENDENTE' && (
            <>
              <Button
                title="Marcar urgente"
                onPress={async () => {
                  await urgent(o.id)
                  await notify(o.entregadorEmail)
                }}
              />
              <Button
                title="Editar itens ou entregador"
                onPress={() => {
                  useCart.setState({
                    counter: false,
                    edit: o.id,
                    client: o.clienteId,
                    cart: Object.fromEntries(
                      o.itens.map((i) => [i.opcao || i.produtoId, i.quantidade]),
                    ),
                  })
                  router.push('/(admin)/nova-entrega/produtos')
                }}
              />
            </>
          )}
          {o.processada && o.status !== 'CANCELADA' && (
            <Button
              title="Enviar comprovante no WhatsApp"
              onPress={() =>
                whatsapp(
                  o.telefone,
                  [
                    'Bornelli Água e Gás',
                    dateLabel(o.entregueEm || o.criadoEm),
                    ...o.itens.map(
                      (i) => i.quantidade + ' × ' + i.nome + ' ' + money(i.subtotalCentavos),
                    ),
                    'Total ' + money(o.totalCentavos),
                    ...Object.entries(parts(o)).map(([k, n]) => k + ' ' + money(n)),
                  ].join('\n'),
                )
              }
            />
          )}
          {o.status !== 'CANCELADA' && (
            <>
              {!o.processada && (
                <Button
                  title="Reenviar alerta"
                  onPress={async () => {
                    await notify(o.entregadorEmail)
                    Alert.alert('Alerta enviado ao serviço de notificações')
                  }}
                />
              )}
              {o.processada && pin.field}
              <Field label="Motivo do cancelamento" value={reason} onChangeText={set} />
              <Button
                kind="light"
                disabled={!reason.trim()}
                title="Cancelar entrega"
                confirm="Cancelar e devolver os itens ao estoque?"
                onPress={async () => {
                  if (o.processada) await pin.verify()
                  await cancel(o.id, reason, o.processada)
                }}
              />
            </>
          )}
        </Ticket>
      ) : (
        <Empty />
      )}
    </Page>
  )
}

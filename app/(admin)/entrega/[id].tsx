import { useState } from 'react'
import { Alert } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Page, Button, Line, Field } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRows } from '@/lib/firebase'
import { labels, dateLabel, money } from '@/lib/formatacao'
import { receive, cancel } from '@/services/entregaService'
import { notify } from '@/lib/notificacoes'
export default function Detail() {
  const { id } = useLocalSearchParams(),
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
              confirm={'Recebeu ' + money(o.totalCentavos) + '?'}
              onPress={() => receive(o.id)}
            />
          )}
          {['PENDENTE', 'A_CAMINHO'].includes(o.status) && (
            <>
              <Button
                title="Reenviar alerta"
                onPress={async () => {
                  await notify(o.entregadorEmail)
                  Alert.alert('Alerta enviado ao serviço de notificações')
                }}
              />
              <Field label="Motivo do cancelamento" value={reason} onChangeText={set} />
              <Button
                kind="light"
                disabled={!reason.trim()}
                title="Cancelar entrega"
                confirm="Cancelar e devolver os itens ao estoque?"
                onPress={() => cancel(o.id, reason)}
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

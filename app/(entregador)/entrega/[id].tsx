import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Page, Button, Line, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRows, email } from '@/lib/firebase'
import { report } from '@/services/entregaService'
import { parts, sumMap } from '@/lib/calculos'
import { labels, money } from '@/lib/formatacao'
import { Chat, alertPeer } from '@/features/entregas/Chat'
export default function Detail() {
  const { id } = useLocalSearchParams(),
    list = useRows('rotas', 'entregadorEmail', email()),
    o = list.rows.find((r) => r.id === id),
    [skip, set] = useState(false),
    [exceptions, show] = useState(false)
  if (!o)
    return (
      <Page title="Entrega" sources={[list]}>
        <Empty />
      </Page>
    )
  const active = ['PENDENTE', 'A_CAMINHO'].includes(o.status)
  const title = Object.entries(parts(o))
    .filter(([, v]) => v)
    .map(([k, v]) =>
      k === 'MARCOU'
        ? 'Ficou marcado'
        : k === 'VALE'
          ? 'Já estava pago'
          : labels[k as keyof typeof labels] + ' ' + money(v),
    )
    .join(' • ')
  return (
    <Page title={labels[o.status]} sources={[list]}>
      <Ticket order={o} navigate={active}>
        {o.status === 'PENDENTE' && (
          <Button
            title="Peguei, saindo para entregar"
            onPress={() => report(o.id, undefined, '', o.revisao)}
          />
        )}
        {o.status === 'A_CAMINHO' && (
          <>
            <Button
              kind="accent"
              title={
                (o.totalCentavos ? 'Entreguei • ' + title : 'Troca realizada') +
                (o.trocoCentavos ? ' • troco ' + money(o.trocoCentavos) : '')
              }
              onPress={() => report(o.id, skip ? {} : o.limites, '', o.revisao)}
            />
            {!!sumMap(o.limites) && (
              <Button
                title={skip ? 'Sem vazio • toque para corrigir' : 'Não peguei o vazio'}
                kind="light"
                onPress={() => set(!skip)}
              />
            )}
          </>
        )}
        <Line>{o.ocorrencia}</Line>
        {!!o.anterior && !!o.acaoEm && Date.now() - o.acaoEm.toMillis() < 300000 && (
          <Button
            title="Desfazer último check"
            kind="light"
            onPress={() => report(o.id, undefined, 'DESFAZER', o.revisao)}
          />
        )}
        {active && (
          <>
            <Button title="Informar problema" kind="light" onPress={() => show(!exceptions)} />
            {exceptions && (
              <Row>
                {[
                  'Cliente não estava',
                  'Endereço errado',
                  'Cliente recusou',
                  'Entreguei parcial',
                  'Produto com defeito/vazando',
                ].map((s) => (
                  <Button
                    key={s}
                    title={s}
                    kind="light"
                    onPress={async () => {
                      await report(o.id, undefined, s, o.revisao)
                      await alertPeer(false, email(), 'Ocorrência na entrega').catch(() => {})
                    }}
                  />
                ))}
              </Row>
            )}
          </>
        )}
      </Ticket>
      <Chat id={o.id} />
    </Page>
  )
}

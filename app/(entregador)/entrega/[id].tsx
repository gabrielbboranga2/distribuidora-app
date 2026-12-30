import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Page, Button, Line, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { email } from '@/lib/firebase'
import { Photo } from '@/components/Photo'
import { check as report, useRoutes } from '@/lib/offline'
import type { Counts } from '@/types'
import { Amount } from '@/components/CampoDinheiro'
import { parts, sumMap, pileNames } from '@/lib/calculos'
import { labels, money } from '@/lib/formatacao'
import { Chat, alertPeer } from '@/features/entregas/Chat'
export default function Detail() {
  const { id } = useLocalSearchParams(),
    list = useRoutes(),
    o = list.rows.find((r) => r.id === id),
    [photo, attach] = useState(''),
    [got, setGot] = useState<Counts>({}),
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
              onPress={() => report(o.id, skip ? got : o.limites, '', o.revisao)}
            />
            {!!sumMap(o.limites) && (
              <Button
                title={skip ? 'Sem vazio • toque para corrigir' : 'Não peguei o vazio'}
                kind="light"
                onPress={() => {
                  set(!skip)
                  setGot({})
                }}
              />
            )}
          </>
        )}
        {skip &&
          o.status === 'A_CAMINHO' &&
          Object.entries(o.limites).map(([k, n]) => (
            <Amount
              key={k}
              quantity
              label={'Recolhidos • ' + (pileNames[k] || k) + ' de ' + n}
              value={got[k] || 0}
              onChange={(v) => setGot({ ...got, [k]: Math.min(v, n) })}
            />
          ))}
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
              <>
                <Photo value={photo} onChange={attach} />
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
                        await report(o.id, undefined, s, o.revisao, photo)
                        await alertPeer(false, email(), 'Ocorrência na entrega').catch(() => {})
                      }}
                    />
                  ))}
                </Row>
              </>
            )}
          </>
        )}
      </Ticket>
      <Chat id={o.id} />
    </Page>
  )
}

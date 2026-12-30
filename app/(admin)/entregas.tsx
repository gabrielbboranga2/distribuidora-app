import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Page, Button, Line, Choice, c } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRows } from '@/lib/firebase'
import { labels, dateLabel } from '@/lib/formatacao'
import type { Counts } from '@/types'
export default function Orders() {
  const list = useRows('entregas'),
    [tab, set] = useState('PENDENTE'),
    [now, tick] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const rows = list.rows.filter((o) => o.status === tab),
    counts: Counts = {}
  for (const o of list.rows)
    if (o.status === 'PENDENTE')
      for (const i of o.itens) counts[i.nome] = (counts[i.nome] || 0) + i.quantidade
  return (
    <Page title="Entregas para fazer" sources={[list]}>
      <Line bold size={22}>
        Separar:{' '}
        {Object.entries(counts)
          .map(([k, n]) => n + ' × ' + k)
          .join(', ') || 'fila livre'}
      </Line>
      <Choice
        values={
          [
            'PENDENTE',
            'A_CAMINHO',
            'ENTREGUE_AGUARDANDO_DINHEIRO',
            'OCORRENCIA',
            'FINALIZADA',
            'CANCELADA',
          ] as const
        }
        value={tab}
        labels={{
          ...labels,
          PENDENTE: 'Para preparar',
          OCORRENCIA: 'Ocorrências • ' + list.rows.filter((o) => o.status === 'OCORRENCIA').length,
        }}
        onChange={set}
      />
      {!rows.length && <Empty />}
      {rows
        .sort(
          (a, b) =>
            Number(!!b.urgente) - Number(!!a.urgente) || b.criadoEm?.seconds - a.criadoEm?.seconds,
        )
        .map((o) => {
          const minutes = Math.floor((now - o.criadoEm?.toMillis()) / 60000)
          return (
            <Ticket key={o.id} order={o}>
              <Line>{o.entregadorEmail || 'Balcão'}</Line>
              <Line>{o.ocorrencia}</Line>
              {['PENDENTE', 'A_CAMINHO'].includes(tab) && (
                <Line bold color={minutes >= 30 ? c.error : c.primary}>
                  {minutes} min •{' '}
                  {tab === 'PENDENTE' && minutes >= 5 ? 'Saída não confirmada' : labels[o.status]}
                </Line>
              )}
              <Button
                title={'Conferir • ' + dateLabel(o.criadoEm)}
                onPress={() => router.push('/(admin)/entrega/' + o.id)}
              />
            </Ticket>
          )
        })}
    </Page>
  )
}

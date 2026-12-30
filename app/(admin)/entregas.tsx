import { router } from 'expo-router'
import { Page, Button } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRows } from '@/lib/firebase'
import { labels, dateLabel } from '@/lib/formatacao'
export default function Orders() {
  const list = useRows('entregas')
  return (
    <Page title="Entregas" sources={[list]}>
      {!list.rows.length && <Empty />}
      {[...list.rows]
        .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
        .map((o) => (
          <Ticket key={o.id} order={o}>
            <Button
              title={labels[o.status] + ' • ' + dateLabel(o.criadoEm)}
              onPress={() => router.push('/(admin)/entrega/' + o.id)}
            />
          </Ticket>
        ))}
    </Page>
  )
}

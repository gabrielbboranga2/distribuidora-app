import { router, useLocalSearchParams } from 'expo-router'
import { Page, Button } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import Hold from '@/components/ModalConfirmacaoSegurar'
import { useRows, email } from '@/lib/firebase'
import { report } from '@/services/entregaService'
export default function Detail() {
  const { id } = useLocalSearchParams(),
    list = useRows('rotas', 'entregadorEmail', email()),
    o = list.rows.find((r) => r.id === id)
  return (
    <Page title="Entrega" sources={[list]}>
      {o ? (
        <Ticket order={o} navigate={['PENDENTE', 'A_CAMINHO'].includes(o.status)}>
          {o.status === 'PENDENTE' && (
            <Button kind="accent" title="A caminho" onPress={() => report(o.id)} />
          )}
          {['PENDENTE', 'A_CAMINHO'].includes(o.status) && (
            <Hold order={o} done={() => router.back()} />
          )}
        </Ticket>
      ) : (
        <Empty />
      )}
    </Page>
  )
}

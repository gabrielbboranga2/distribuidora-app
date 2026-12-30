import { useEffect } from 'react'
import { Alert, View } from 'react-native'
import { router } from 'expo-router'
import { Page, Button, message, Line } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { email, useRows } from '@/lib/firebase'
import { Header } from '@/components/Marca'
import { register } from '@/lib/notificacoes'
export default function Queue({ history = false }: { history?: boolean }) {
  const list = useRows('rotas', 'entregadorEmail', email())
  useEffect(() => {
    if (!history) register().catch((e) => Alert.alert('Ative os alertas', message(e)))
  }, [history])
  const rows = list.rows
    .filter((o) => ['PENDENTE', 'A_CAMINHO'].includes(o.status) !== history)
    .sort((a, b) => b.criadoEm?.toMillis() - a.criadoEm?.toMillis())
  return (
    <Page title={history ? 'Histórico' : ''} home={!history} sources={[list]}>
      {!history && (
        <>
          <Header />
          <Line size={28} bold>
            Minha rota • {rows.length}
          </Line>
        </>
      )}
      {!history && (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button
            title="Histórico"
            kind="light"
            onPress={() => router.push('/(entregador)/historico')}
          />
          <Button
            title="Ativar alertas"
            kind="light"
            onPress={async () => {
              await register()
              Alert.alert('Alertas ativados')
            }}
          />
        </View>
      )}
      {!rows.length && (
        <Empty
          text={history ? 'Sem entregas anteriores.' : 'Fila livre. Seus pedidos aparecerão aqui.'}
        />
      )}
      {rows.map((o) => (
        <Ticket key={o.id} order={o} navigate={!history}>
          <Button
            title={
              history
                ? o.status === 'CANCELADA'
                  ? 'Cancelada • ver'
                  : 'Entregue • ver'
                : 'Abrir entrega'
            }
            onPress={() => router.push('/(entregador)/entrega/' + o.id)}
          />
        </Ticket>
      ))}
    </Page>
  )
}

import { sunlight, Page, Button, Line, Card, c } from '@/components/BotaoGrande'
import { Chat } from './Chat'
import { useEffect, useRef, useState } from 'react'
import { Alert, View, AppState, Linking } from 'react-native'
import { router } from 'expo-router'
import Empty from '@/components/EstadoVazio'
import Ticket from '@/components/CardEntrega'
import { useRoutes } from '@/lib/offline'
import { Header } from '@/components/Marca'
import { register, localAlert } from '@/lib/notificacoes'
export default function Queue({ history = false }: { history?: boolean }) {
  const sun = sunlight((s) => s.on)
  const list = useRoutes()
  const [status, setStatus] = useState<Awaited<ReturnType<typeof register>>>()
  const seen = useRef<Set<string> | undefined>(undefined)
  useEffect(() => {
    if (history) return
    let live = true
    const refresh = () => {
      void register().then((value) => {
        if (live) setStatus(value)
      })
    }
    refresh()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => {
      live = false
      sub.remove()
    }
  }, [history])
  useEffect(() => {
    if (history || list.loading || list.error || list.cached) return
    const previous = seen.current
    seen.current = new Set(list.rows.map((o) => o.id))
    if (!previous || status?.enabled || AppState.currentState !== 'active') return
    if (list.rows.some((o) => o.status === 'PENDENTE' && !previous.has(o.id))) {
      localAlert().catch(() => Alert.alert('Nova entrega', 'Confira o novo pedido na fila.'))
    }
  }, [history, list.rows, list.loading, list.error, list.cached, status])
  const rows = list.rows
    .filter((o) => ['PENDENTE', 'A_CAMINHO'].includes(o.status) !== history)
    .sort(
      (a, b) =>
        Number(!!b.urgente) - Number(!!a.urgente) ||
        b.criadoEm?.toMillis() - a.criadoEm?.toMillis(),
    )
  return (
    <Page title={history ? 'Histórico' : ''} home={!history} sources={[list]}>
      {!history && (
        <>
          <Header />
          <Button title="Carga, rota e turno" onPress={() => router.push('/(entregador)/carga')} />
          <Button
            kind="light"
            title={sun ? 'Modo normal' : 'Alto contraste • sol'}
            onPress={() => sunlight.setState({ on: !sun })}
          />
          <Button kind="light" title="Ajuda" onPress={() => router.push('/(entregador)/ajuda')} />
          <Chat />
          <Line size={28} bold>
            Minha rota • {rows.length}
          </Line>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button
              title="Histórico"
              kind="light"
              onPress={() => router.push('/(entregador)/historico')}
            />
            <Button title="Testar som local" kind="light" onPress={() => localAlert(true)} />
          </View>
          <Card>
            <Line
              size={16}
              bold
              color={status?.enabled ? c.success : status ? c.error : c.disabled}
            >
              {status?.message ?? 'Conectando aos alertas…'}
            </Line>
            {status && !status.enabled && (
              <>
                <Line size={16}>
                  Mantenha Minha rota aberta para acompanhar novos pedidos. O teste local verifica
                  só o som deste aparelho.
                </Line>
                <Button
                  title={status.settings ? 'Abrir ajustes' : 'Ativar alertas'}
                  onPress={async () => {
                    if (status.settings) {
                      await Linking.openSettings()
                      return
                    }
                    setStatus(await register(true))
                  }}
                />
              </>
            )}
          </Card>
        </>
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
                ? o.status === 'OCORRENCIA'
                  ? 'Ocorrência • ver'
                  : o.status === 'CANCELADA'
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

import { useDaily } from '@/lib/backup'
import { Pending } from '@/lib/offline'
import { useAgenda } from '@/features/entregas/Agenda'
import { localAlert, register } from '@/lib/notificacoes'
import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { Alert, View, Text } from 'react-native'
import { useRows } from '@/lib/firebase'
import { reconcile } from '@/services/entregaService'
import { reset } from '@/features/entregas/cart'
const warned = new Set<string>()
export default function Layout() {
  useDaily()
  useAgenda()
  const orders = useRows('entregas'),
    routes = useRows('rotas')
  useEffect(() => {
    void register()
  }, [])
  useEffect(() => {
    const check = () => {
      for (const o of orders.rows) {
        if (!['PENDENTE', 'A_CAMINHO'].includes(o.status)) continue
        const minutes = (Date.now() - o.criadoEm?.toMillis()) / 60000
        const title =
          minutes >= 30
            ? 'Espera acima de 30 minutos'
            : minutes >= 5 && o.status === 'PENDENTE'
              ? 'Saída não confirmada'
              : ''
        if (title && !warned.has(o.id + title)) {
          warned.add(o.id + title)
          void localAlert(false, title).catch(() => Alert.alert(title, o.clienteNome))
        }
      }
    }
    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [orders.rows])
  useEffect(
    () => () => {
      reset()
    },
    [],
  )
  useEffect(() => {
    if (orders.cached || routes.cached) return
    const pending = routes.rows.filter((r) =>
      orders.rows.some(
        (o) =>
          r.id === o.id &&
          !o.dinheiroRecebidoEm &&
          o.status !== 'CANCELADA' &&
          (r.status !== o.status || r.revisao !== o.revisao) &&
          r.status !== 'CANCELADA',
      ),
    )
    let live = true
    async function sync() {
      for (const r of pending) {
        if (!live) return
        try {
          await reconcile(r.id)
        } catch {
          if (live)
            Alert.alert(
              'Conferência pendente',
              'Confira a conexão e os vazios da entrega de ' + r.clienteNome,
              [{ text: 'Repetir', onPress: routes.retry }],
            )
          break
        }
      }
    }
    void sync()
    return () => {
      live = false
    }
  }, [orders.rows, routes.rows, orders.cached, routes.cached, routes.retry])
  return (
    <View style={{ flex: 1 }}>
      {!!(orders.error || routes.error) && (
        <Text
          accessibilityRole="button"
          onPress={() => {
            orders.retry()
            routes.retry()
          }}
          style={{ padding: 24, backgroundColor: '#FFD438', color: '#102B48' }}
        >
          Conferência de rotas indisponível. Toque para tentar de novo.
        </Text>
      )}
      <Pending />
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  )
}

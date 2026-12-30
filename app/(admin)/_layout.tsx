import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { Alert, View, Text } from 'react-native'
import { useRows } from '@/lib/firebase'
import { reconcile } from '@/services/entregaService'
import { reset } from '@/features/entregas/cart'
export default function Layout() {
  const orders = useRows('entregas'),
    routes = useRows('rotas')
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
        (o) => r.id === o.id && !o.processada && r.status !== o.status && r.status !== 'CANCELADA',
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
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  )
}

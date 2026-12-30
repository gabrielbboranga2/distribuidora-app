import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import {
  getDocFromServer,
  getDocs,
  collection,
  query,
  where,
  updateDoc,
} from '@react-native-firebase/firestore'
import { auth, db, ref, ensure } from './firebase'
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})
export async function register() {
  await Notifications.setNotificationChannelAsync('entregas', {
    name: 'Entregas',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 400, 200, 400],
  })
  const { granted } = await Notifications.requestPermissionsAsync()
  ensure(granted, 'Ative as notificações nos ajustes do Android.')
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId
  ensure(projectId, 'Vincule o projeto ao Expo.')
  const token = await Notifications.getExpoPushTokenAsync({ projectId })
  await updateDoc(ref('usuarios', auth.currentUser!.uid), { pushToken: token.data })
}
export async function notify(email: string, test = false) {
  const permit = await getDocFromServer(ref('emailsPermitidos', email))
  ensure(permit.data()?.ativo && permit.data()?.perfil === 'ENTREGADOR', 'Entregador sem acesso.')
  const users = await getDocs(query(collection(db, 'usuarios'), where('email', '==', email)))
  const to = users.docs
    .find((u) => u.data().ativo && u.data().perfil === 'ENTREGADOR' && u.data().pushToken)
    ?.data().pushToken
  ensure(to, 'Este entregador ainda não ativou os alertas.')
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      title: test ? 'Bornelli • Teste de alerta' : 'Nova entrega',
      body: test
        ? 'Teste de som e vibração. Não há pedido para entregar.'
        : 'Abra a fila para conferir o pedido.',
      ttl: test ? 240 : 1800,
      channelId: 'entregas',
      sound: 'default',
      priority: 'high',
    }),
  })
  const ticket = (await response.json()) as { data?: { status: string } | { status: string }[] }
  ensure(
    response.ok &&
      (Array.isArray(ticket.data) ? ticket.data[0]?.status : ticket.data?.status) === 'ok',
    'O serviço de alertas recusou o envio.',
  )
}

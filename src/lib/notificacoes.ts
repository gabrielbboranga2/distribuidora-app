import { requireNativeModule } from 'expo'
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
type Stage = 'permissao' | 'android' | 'expo' | 'cadastro'
type PushStatus = { enabled: boolean; message: string; settings?: boolean }
const manager = requireNativeModule<{ getDevicePushTokenAsync: () => Promise<string> }>(
  'ExpoPushTokenManager',
)
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
async function timed<T>(task: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT')), 15000)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
function explain(stage: Stage, error: unknown): PushStatus {
  const raw = String(error)
  const disabled = { enabled: false }
  if (stage === 'permissao')
    return {
      ...disabled,
      settings: true,
      message: 'Permita notificações e ative o canal Entregas nos ajustes do Android.',
    }
  if (stage === 'cadastro')
    return {
      ...disabled,
      message:
        'O celular foi identificado, mas o registro no sistema falhou. Confira a internet e tente novamente. (CADASTRO)',
    }
  if (stage === 'expo')
    return {
      ...disabled,
      message:
        'Não foi possível registrar o celular no Expo. Alterne entre Wi-Fi e dados móveis e tente de novo. (EXPO)',
    }
  if (/MISSING_INSTANCEID_SERVICE|PLAY_SERVICES|SERVICE_VERSION_UPDATE_REQUIRED/.test(raw))
    return {
      ...disabled,
      message: 'Confira se o Google Play Services está instalado, ativado e atualizado. (PLAY)',
    }
  if (/FIS_AUTH_ERROR|AUTHENTICATION_FAILED|INVALID_SENDER|BAD_CONFIG|SENDER_ID_MISMATCH/.test(raw))
    return {
      ...disabled,
      message:
        'O Google não autorizou o registro. Confira a data e hora automáticas e tente novamente. (FCM-AUTH)',
    }
  if (/TOO_MANY_REGISTRATIONS|TOO_MANY_REQUESTS/.test(raw))
    return {
      ...disabled,
      message:
        'O Google limitou as tentativas. Aguarde alguns minutos antes de tentar de novo. (FCM-LIMITE)',
    }
  if (/SERVICE_NOT_AVAILABLE|TIMEOUT|NETWORK/.test(raw))
    return {
      ...disabled,
      message:
        'O Google não respondeu. Teste outra rede e confira as atualizações do Google Play Services. (FCM-REDE)',
    }
  return {
    ...disabled,
    message:
      'O Android não registrou o celular. Atualize o Google Play Services e reinicie o aparelho. (FCM-ANDROID)',
  }
}
async function activate(uid: string, manual: boolean): Promise<PushStatus> {
  let stage: Stage = 'permissao'
  try {
    await Notifications.setNotificationChannelAsync('entregas', {
      name: 'Entregas',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 400, 200, 400],
    })
    const initial = await Notifications.getPermissionsAsync()
    const permission =
      initial.granted || !initial.canAskAgain
        ? initial
        : await Notifications.requestPermissionsAsync()
    const channel = await Notifications.getNotificationChannelAsync('entregas')
    if (!permission.granted || channel?.importance === Notifications.AndroidImportance.NONE)
      return explain(stage, null)
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (uid !== auth.currentUser?.uid) throw Error('SESSION')
        stage = 'android'
        // No SDK 55, o wrapper mantém a Promise rejeitada. Uma nova chamada nativa permite recuperar sem reiniciar.
        const data = await timed(manager.getDevicePushTokenAsync())
        if (!data) throw Error('EMPTY')
        stage = 'expo'
        const projectId =
          Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId
        if (!projectId) throw Error('PROJECT')
        const token = await timed(
          Notifications.getExpoPushTokenAsync({
            projectId,
            devicePushToken: { type: 'android', data },
          }),
        )
        stage = 'cadastro'
        if (uid !== auth.currentUser?.uid || !token.data) throw Error('SESSION')
        await timed(updateDoc(ref('usuarios', uid), { pushToken: token.data }))
        await timed(
          updateDoc(ref('contatos', auth.currentUser?.email?.toLowerCase()), {
            pushToken: token.data,
          }),
        )
        return { enabled: true, message: 'Alertas ativados neste celular.' }
      } catch (error) {
        if (
          attempt === 2 ||
          stage === 'cadastro' ||
          /MISSING_INSTANCEID_SERVICE|TOO_MANY|BAD_CONFIG|SESSION|TIMEOUT/.test(String(error))
        )
          throw error
        await pause((manual ? 1000 : 2000) * (attempt + 1))
      }
    }
  } catch (error) {
    return explain(stage, error)
  }
  return explain(stage, null)
}
let pending: { uid: string; result: Promise<PushStatus> } | undefined
export function register(manual = false) {
  const uid = auth.currentUser?.uid
  if (!uid) return Promise.resolve(explain('cadastro', null))
  if (pending?.uid === uid) return pending.result
  const result = activate(uid, manual).finally(() => {
    if (pending?.result === result) pending = undefined
  })
  pending = { uid, result }
  return result
}
export async function localAlert(test = false, warning = '') {
  const permission = await Notifications.getPermissionsAsync()
  if (!permission.granted) throw Error('Permita as notificações nos ajustes do Android.')
  await Notifications.scheduleNotificationAsync({
    content: {
      title: warning || (test ? 'Bornelli • Teste local' : 'Nova entrega'),
      body: test ? 'Teste de som e vibração deste celular.' : 'Confira o novo pedido na sua rota.',
      sound: 'default',
      vibrate: [0, 400, 200, 400],
    },
    trigger: { channelId: 'entregas' },
  })
}

export async function notify(email: string, test = false) {
  const permit = await getDocFromServer(ref('emailsPermitidos', email))
  ensure(permit.data()?.ativo && permit.data()?.perfil === 'ENTREGADOR', 'Entregador sem acesso.')
  const users = await getDocs(query(collection(db, 'usuarios'), where('email', '==', email)))
  const to = users.docs
    .find((u) => u.data().ativo && u.data().perfil === 'ENTREGADOR' && u.data().pushToken)
    ?.data().pushToken
  ensure(to, 'Este entregador ainda não ativou os alertas.')
  return push(to, test ? 'Bornelli • Teste de alerta' : 'Nova entrega', test)
}
export async function push(to: string, title: string, test = false) {
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      title,
      body: test
        ? 'Teste de som e vibração. Não há pedido para entregar.'
        : 'Abra o app para conferir.',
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

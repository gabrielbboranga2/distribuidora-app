import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import { onSnapshot } from '@react-native-firebase/firestore'
import {
  useFonts,
  Barlow_500Medium,
  Barlow_700Bold,
  Barlow_900Black,
} from '@expo-google-fonts/barlow'
import { ActivityIndicator, Alert } from 'react-native'
import { auth, email, ref } from '@/lib/firebase'
import { logout } from '@/services/authService'
import { syncUser } from '@/services/usuarioService'
import { exit, useSession } from '@/stores/sessaoStore'
import type { Permit } from '@/types'
import { labels } from '@/lib/formatacao'
import { Page, Line, Button, message } from '@/components/BotaoGrande'
export function ErrorBoundary({ retry }: { retry: () => Promise<void> }) {
  return (
    <Page title="Não foi possível abrir esta tela">
      <Button title="Tentar novamente" onPress={retry} />
    </Page>
  )
}
export default function Root() {
  const [fonts, err] = useFonts({ Barlow_500Medium, Barlow_700Bold, Barlow_900Black }),
    [boot, start] = useState(false)
  const { waiting, permit, ready, revision } = useSession()
  useEffect(() => {
    logout()
      .catch(() => Alert.alert('Entre novamente para continuar'))
      .finally(() => start(true))
  }, [])
  useEffect(() => {
    if (!waiting || !auth.currentUser?.emailVerified) return
    let timer: ReturnType<typeof setTimeout>,
      live = true
    const off = onSnapshot(
      ref('emailsPermitidos', email()),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return
        const p = snap.data() as Permit | undefined
        if (!live) return
        if (
          !p?.ativo ||
          !['ADMINISTRACAO', 'ENTREGADOR'].includes(p.perfil) ||
          p.email !== email()
        ) {
          clearTimeout(timer)
          useSession.setState({ permit: undefined, ready: false })
          return
        }
        if (useSession.getState().permit?.perfil === p.perfil) return
        clearTimeout(timer)
        useSession.setState({ permit: p, ready: false })
        syncUser(p).catch((e) => {
          if (live) Alert.alert('Cadastro', message(e))
        })
        timer = setTimeout(() => {
          if (live) useSession.setState({ ready: true })
        }, 2000)
      },
      () => {
        exit()
        Alert.alert('Não foi possível verificar a autorização. Entre novamente.')
      },
    )
    return () => {
      live = false
      off()
      clearTimeout(timer)
    }
  }, [waiting, revision])
  if (!boot || (!fonts && !err)) return <ActivityIndicator size="large" />
  if (permit && !ready)
    return (
      <Page home title="Acesso confirmado">
        <Line bold size={24}>
          Login {labels[permit.perfil]} feito com sucesso
        </Line>
      </Page>
    )
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!waiting}>
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/criar-conta" />
      </Stack.Protected>
      <Stack.Protected guard={waiting && !permit}>
        <Stack.Screen name="(auth)/aguardando-liberacao" />
      </Stack.Protected>
      <Stack.Protected guard={ready && permit?.perfil === 'ADMINISTRACAO'}>
        <Stack.Screen name="(admin)" />
      </Stack.Protected>
      <Stack.Protected guard={ready && permit?.perfil === 'ENTREGADOR'}>
        <Stack.Screen name="(entregador)" />
      </Stack.Protected>
    </Stack>
  )
}

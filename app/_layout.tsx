import { useAccess } from '@/features/auth/useAccess'
import { Stack } from 'expo-router'

import {
  useFonts,
  Barlow_500Medium,
  Barlow_700Bold,
  Barlow_900Black,
} from '@expo-google-fonts/barlow'
import { Brand } from '@/components/Marca'
import { ActivityIndicator, View } from 'react-native'

import { logout } from '@/services/authService'

import { useSession } from '@/stores/sessaoStore'

import { labels } from '@/lib/formatacao'
import { Page, Line, Button } from '@/components/BotaoGrande'
export function ErrorBoundary({ retry }: { retry: () => Promise<void> }) {
  return (
    <Page title="Não foi possível abrir esta tela">
      <Button title="Tentar novamente" onPress={retry} />
    </Page>
  )
}
export default function Root() {
  const [fonts, err] = useFonts({ Barlow_500Medium, Barlow_700Bold, Barlow_900Black })
  const { waiting, permit, ready } = useSession()
  const { state, recheck } = useAccess()
  if (state === 'boot' || (!fonts && !err))
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 24 }}>
        <Brand large />
        <ActivityIndicator size="large" />
      </View>
    )
  if (state === 'checking' || state === 'retry')
    return (
      <Page home title="">
        <Brand large />
        <Line>Verificando acesso…</Line>
        {state === 'retry' ? (
          <>
            <Line>Não foi possível confirmar seu perfil. Confira a conexão e tente novamente.</Line>
            <Button title="Tentar novamente" onPress={recheck} />
            <Button title="Sair" kind="light" onPress={logout} />
          </>
        ) : (
          <ActivityIndicator size="large" />
        )}
      </Page>
    )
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

import { Alert } from 'react-native'
import { Page, Line, Button } from '@/components/BotaoGrande'
import { logout, verify, resend } from '@/services/authService'
import { auth } from '@/lib/firebase'
export default function Waiting() {
  return (
    <Page home title="Aguardando liberação">
      <Line>Seu email ainda não foi liberado pela administração.</Line>
      {!auth.currentUser?.emailVerified && (
        <>
          <Line>Confirme também a propriedade do e-mail pelo link recebido.</Line>
          <Button title="Já verifiquei meu e-mail" onPress={verify} />
          <Button
            title="Reenviar verificação"
            kind="light"
            onPress={async () => {
              await resend()
              Alert.alert('E-mail enviado')
            }}
          />
        </>
      )}
      <Button title="Sair" kind="light" onPress={logout} />
    </Page>
  )
}

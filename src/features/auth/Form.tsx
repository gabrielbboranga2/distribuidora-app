import { Alert, View } from 'react-native'
import { router } from 'expo-router'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Brand } from '@/components/Marca'
import { login, recover } from '@/services/authService'
import { Page, Card, Field, Button, Line, c, message } from '@/components/BotaoGrande'
const schema = z.object({
  email: z.string().trim().toLowerCase().email('Confira o e-mail.'),
  password: z.string().min(6, 'Use pelo menos 6 caracteres.'),
  confirmation: z.string(),
})
export default function Form({ create = false }: { create?: boolean }) {
  const { control, handleSubmit, getValues } = useForm({
    resolver: zodResolver(
      schema.refine((v) => !create || v.password === v.confirmation, {
        path: ['confirmation'],
        message: 'As senhas precisam ser iguais.',
      }),
    ),
    defaultValues: { email: '', password: '', confirmation: '' },
  })
  return (
    <Page home title="">
      <View style={{ alignItems: 'center', paddingVertical: create ? 16 : 40 }}>
        <Brand large />
      </View>
      <Card>
        <Line size={28} bold>
          {create ? 'Criar conta' : 'Entrar na Bornelli'}
        </Line>
        <Line color={c.disabled} size={16}>
          {create
            ? 'Use o e-mail liberado pela administração.'
            : 'Acesse o balcão ou consulte sua rota.'}
        </Line>
        {(['email', 'password', 'confirmation'] as const)
          .filter((k) => create || k !== 'confirmation')
          .map((name) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field, fieldState }) => (
                <>
                  <Field
                    label={
                      name === 'email'
                        ? 'E-mail'
                        : name === 'confirmation'
                          ? 'Confirme a senha'
                          : 'Senha'
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType={name === 'email' ? 'email-address' : 'default'}
                    secureTextEntry={name !== 'email'}
                    autoComplete={
                      name === 'email' ? 'email' : create ? 'new-password' : 'current-password'
                    }
                    value={field.value}
                    onChangeText={field.onChange}
                  />
                  {fieldState.error && <Line color={c.error}>{fieldState.error.message}</Line>}
                </>
              )}
            />
          ))}
        <Button
          title={create ? 'Criar conta' : 'Entrar'}
          onPress={handleSubmit(async (v) => {
            try {
              await login(v.email, v.password, create)
            } catch (e) {
              Alert.alert('Acesso', message(e))
            }
          })}
        />
      </Card>
      {create ? (
        <Button title="Voltar ao login" kind="light" onPress={() => router.replace('/login')} />
      ) : (
        <>
          <Button title="Criar conta" kind="light" onPress={() => router.push('/criar-conta')} />
          <Button
            title="Esqueci a senha"
            kind="light"
            onPress={async () => {
              const result = schema.shape.email.safeParse(getValues('email'))
              if (!result.success)
                throw new Error('Informe um e-mail válido para recuperar a senha.')
              await recover(result.data)
              Alert.alert(
                'Confira sua caixa de entrada',
                'Se houver uma conta, enviaremos o link para trocar a senha.',
              )
            }}
          />
        </>
      )}
    </Page>
  )
}

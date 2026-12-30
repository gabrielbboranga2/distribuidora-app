import { useState, useEffect } from 'react'
import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store'
import { auth, ensure } from '@/lib/firebase'
import { Button, Field, Line } from '@/components/BotaoGrande'
import { Alert } from 'react-native'
const key = () => 'admin.' + auth.currentUser?.uid
export function usePin() {
  const [pin, set] = useState(''),
    [active, enable] = useState(false)
  useEffect(() => {
    getItemAsync(key())
      .then((v) => enable(!!v))
      .catch(() => enable(true))
  }, [])
  async function verify() {
    const k = key(),
      stored = await getItemAsync(k)
    if (!stored) return
    ensure(
      Number(await getItemAsync(k + '.timeout')) <= Date.now(),
      'Aguarde um minuto antes de tentar novamente.',
    )
    set('')
    if (pin !== stored) {
      const n = Number(await getItemAsync(k + '.tries')) + 1
      if (n >= 5) await setItemAsync(k + '.timeout', String(Date.now() + 60000))
      await setItemAsync(k + '.tries', String(n % 5))
      throw Error('PIN incorreto.')
    }
    await deleteItemAsync(k + '.tries')
  }
  return {
    verify,
    active,
    enable,
    field: active ? (
      <Field
        label="PIN administrativo"
        secureTextEntry
        keyboardType="number-pad"
        value={pin}
        maxLength={4}
        onChangeText={set}
      />
    ) : null,
  }
}
export function Pin() {
  const { field, verify, active, enable } = usePin(),
    [next, set] = useState('')
  return (
    <>
      <Line bold>PIN opcional neste aparelho</Line>
      {field}
      <Field
        label="Novo PIN de 4 dígitos"
        secureTextEntry
        keyboardType="number-pad"
        maxLength={4}
        value={next}
        onChangeText={set}
      />
      <Button
        title={active && !next ? 'Desativar PIN' : 'Salvar PIN'}
        onPress={async () => {
          await verify()
          if (!next && active) await deleteItemAsync(key())
          else {
            ensure(/^\d{4}$/.test(next), 'Use quatro dígitos.')
            await setItemAsync(key(), next)
          }
          enable(!!next)
          set('')
          Alert.alert('PIN atualizado')
        }}
      />
    </>
  )
}

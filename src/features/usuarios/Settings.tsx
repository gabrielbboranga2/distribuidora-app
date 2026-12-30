import { useState } from 'react'
import { Alert } from 'react-native'
import { Card, Button, Field, Line } from '@/components/BotaoGrande'
import { useRows, ref, stamp, transact } from '@/lib/firebase'
import { pix } from '@/lib/pix'
import { Pin } from '@/features/auth/Pin'
import { register } from '@/lib/notificacoes'
export function Settings() {
  const list = useRows('ajustes'),
    config = list.rows.find((x) => x.id === 'loja'),
    [key, set] = useState<string>(),
    [name, rename] = useState<string>(),
    [city, change] = useState<string>()
  const chave = (key ?? config?.chave ?? '').trim(),
    nome = name ?? config?.nome ?? 'Bornelli',
    cidade = city ?? config?.cidade ?? ''
  return (
    <Card>
      <Button
        title="Ativar alertas da administração"
        onPress={async () => Alert.alert((await register(true)).message)}
      />
      <Pin />
      <Line bold>Receber por Pix</Line>
      <Field label="Chave Pix" value={key ?? chave} onChangeText={set} autoCapitalize="none" />
      <Field label="Recebedor" value={nome} onChangeText={rename} />
      <Field label="Cidade" value={cidade} onChangeText={change} />
      <Button
        title="Salvar Pix"
        confirm="Confere a chave para os próximos pedidos?"
        onPress={async () => {
          pix(chave, nome, cidade, 1)
          await transact(async (tx) => {
            const r = ref('ajustes', 'loja')
            tx.set(
              r,
              { ...((await tx.get(r)).exists() ? {} : stamp()), chave, nome, cidade },
              { merge: true },
            )
          })
          Alert.alert('Pix configurado')
        }}
      />
    </Card>
  )
}

import { usePin } from '@/features/auth/Pin'
import { useState } from 'react'
import { Alert } from 'react-native'
import { Card, Button, Field, Choice } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { money, labels } from '@/lib/formatacao'
import { payDebt } from '@/services/fiadoService'
import type { Method } from '@/types'
export default function Payment({ id }: { id: string }) {
  const pin = usePin()
  const [value, set] = useState(0),
    [method, choose] = useState<Method>('DINHEIRO'),
    [mode, select] = useState('normal'),
    [note, write] = useState('')
  return (
    <Card>
      <Choice
        values={['normal', 'plus', 'minus']}
        labels={{ normal: 'Pagamento', plus: 'Corrigir (+ dívida)', minus: 'Corrigir (− dívida)' }}
        value={mode}
        onChange={select}
      />
      <Amount label="Valor" value={value} onChange={set} />
      {mode === 'normal' ? (
        <Choice
          values={['DINHEIRO', 'PIX', 'CARTAO'] as const}
          value={method}
          onChange={choose}
          labels={labels}
        />
      ) : (
        <Field label="Motivo e lançamento corrigido" value={note} onChangeText={write} />
      )}
      {mode === 'minus' && pin.field}
      <Button
        title={mode === 'normal' ? 'Receber pagamento' : 'Registrar correção'}
        confirm={
          'Confirmar ' +
          money(value) +
          ' • ' +
          (mode === 'normal'
            ? labels[method]
            : mode === 'plus'
              ? 'aumentar dívida'
              : 'reduzir dívida') +
          '?'
        }
        onPress={async () => {
          if (mode === 'minus') await pin.verify()
          await payDebt(
            id,
            value,
            method,
            mode === 'normal' ? undefined : { debit: mode === 'plus', note },
          )
          set(0)
          write('')
          select('normal')
          Alert.alert('Lançamento salvo')
        }}
      />
    </Card>
  )
}

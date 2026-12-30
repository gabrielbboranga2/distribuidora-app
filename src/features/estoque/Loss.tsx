import { useState } from 'react'
import { Button, Choice, Line } from '@/components/BotaoGrande'
import { Photo } from '@/components/Photo'
import { Amount } from '@/components/CampoDinheiro'
import { usePin } from '@/features/auth/Pin'
import { ref, read, stamp, transact, ensure, useRows } from '@/lib/firebase'
import { balance } from '@/lib/calculos'
export function Loss({ id }: { id: string }) {
  const [open, show] = useState(false)
  return open ? (
    <Form id={id} close={() => show(false)} />
  ) : (
    <Button kind="light" title="Baixar vasilhame" onPress={() => show(true)} />
  )
}
function Form({ id, close }: { id: string; close: () => void }) {
  const [photo, set] = useState(''),
    [n, count] = useState(1),
    [reason, choose] = useState('Avariado'),
    pin = usePin(),
    events = useRows('eventos', 'produtoId', id)
  return (
    <>
      <Amount label="Quantidade" quantity value={n} onChange={count} />
      <Choice
        values={['Avariado', 'Trincado', 'Vencido']}
        value={reason}
        labels={{ Avariado: 'Avariado', Trincado: 'Trincado', Vencido: 'Vencido' }}
        onChange={choose}
      />
      <Photo value={photo} onChange={set} />
      {pin.field}
      <Button
        title="Registrar baixa"
        confirm={'Retirar ' + n + ' vazios da pilha?'}
        onPress={async () => {
          await pin.verify()
          ensure(n > 0, 'Informe a quantidade.')
          await transact(async (tx) => {
            const p = await read(tx, 'produtos', id)
            tx.update(ref('produtos', id), {
              estoqueVazios: balance(p.estoqueVazios, 0, n),
              avariados: (p.avariados || 0) + n,
            })
            tx.set(ref('eventos'), {
              ...stamp(),
              tipo: 'BAIXA',
              descricao: reason,
              quantidade: n,
              produtoId: id,
              foto: photo,
            })
          })
          close()
        }}
      />
      <Button title="Voltar" kind="light" onPress={close} />
      {events.rows
        .filter((e) => e.tipo === 'BAIXA')
        .map((e) => (
          <Line key={e.id}>
            {e.descricao} • {e.quantidade}
          </Line>
        ))}
    </>
  )
}

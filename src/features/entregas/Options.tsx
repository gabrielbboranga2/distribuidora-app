import { useState } from 'react'
import { Alert } from 'react-native'
import { router } from 'expo-router'
import { addDoc, collection } from '@react-native-firebase/firestore'
import { Button, Card, Field, Line } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { whatsapp } from '@/components/IrAoDestino'
import { usePin } from '@/features/auth/Pin'
import { db, ensure, stamp } from '@/lib/firebase'
import { day, money, local } from '@/lib/formatacao'
import { total } from '@/lib/calculos'
import { reset } from './cart'
import type { Sale } from '@/services/entregaService'
export function Options({
  sale,
  phone,
  name,
  valid,
}: {
  sale: Sale
  phone?: string
  name: string
  valid: boolean
}) {
  const [open, show] = useState(false),
    [date, set] = useState(day()),
    [hour, time] = useState('12:00'),
    [title, rename] = useState(''),
    [value, amount] = useState(0),
    pin = usePin()
  const description = sale.review.map((i) => i.quantidade + ' × ' + i.nome).join(', '),
    sum = total(sale.review) - (sale.discount || 0)
  async function schedule(tipo: string) {
    const when = Date.parse(date + 'T' + hour + ':00-03:00')
    ensure(
      Number.isFinite(when) &&
        when > Date.now() &&
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(hour) &&
        new Date(when - 10800000).toISOString().slice(0, 10) === date,
      'Informe data e horário futuros de São Paulo.',
    )
    await addDoc(collection(db, 'eventos'), {
      ...stamp(),
      tipo,
      descricao: name + ' • ' + description,
      quando: when,
      data: date,
      pedido: sale,
      valor: sum,
    })
    reset()
    router.dismissAll()
    router.replace('/(admin)/inicio')
  }
  return (
    <>
      <Button
        title="Orçamento no WhatsApp"
        kind="light"
        onPress={() =>
          whatsapp(
            phone,
            'Bornelli • Orçamento de ' +
              day() +
              '\n' +
              description +
              '\nTotal ' +
              money(sum) +
              ' • sujeito à disponibilidade.',
          )
        }
      />
      <Button
        title={open ? 'Fechar opções' : 'Programar ou criar promoção'}
        kind="light"
        onPress={() => show(!open)}
      />
      {open && (
        <Card>
          {!sale.counter && (
            <>
              <Line>Agora em São Paulo • {local().toLocaleTimeString('pt-BR')}</Line>
              <Field label="Data • AAAA-MM-DD" value={date} onChangeText={set} />
              <Field label="Horário • HH:mm" value={hour} onChangeText={time} />
              <Line>
                O envio usa o estoque e os preços disponíveis no horário programado. Mantenha a
                administração aberta.
              </Line>
              <Button
                disabled={!valid}
                title="Agendar envio"
                confirm={
                  'Enviar automaticamente em ' + date + ' às ' + hour + ' por ' + money(sum) + '?'
                }
                onPress={() => schedule('AGENDA')}
              />
              <Button
                disabled={!valid}
                title="Sugerir toda semana"
                confirm="Salvar sugestão semanal a partir dessa data?"
                onPress={() => schedule('SEMANAL')}
              />
            </>
          )}
          <Line bold>Promoção com os itens deste pedido</Line>
          <Field label="Nome do combo" value={title} onChangeText={rename} />
          <Amount label="Desconto fixo" value={value} onChange={amount} />
          {pin.field}
          <Button
            title="Criar promoção"
            confirm={'Oferecer ' + money(value) + ' de desconto para ' + description + '?'}
            onPress={async () => {
              await pin.verify()
              ensure(
                value && value < total(sale.review) && title.trim(),
                'Confira o nome e o desconto.',
              )
              await addDoc(collection(db, 'eventos'), {
                ...stamp(),
                tipo: 'OFERTA',
                descricao: title,
                dados: Object.fromEntries(Object.entries(sale.cart).filter(([, v]) => v)),
                valor: value,
              })
              show(false)
              Alert.alert('Promoção disponível no resumo do pedido')
            }}
          />
        </Card>
      )}
    </>
  )
}

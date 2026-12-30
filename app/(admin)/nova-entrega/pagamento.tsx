import { Alert } from 'react-native'
import { useState } from 'react'
import { router } from 'expo-router'
import { Page, Card, Button, Line, Choice, c } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { Items } from '@/components/CardEntrega'
import { useRows } from '@/lib/firebase'
import { money, labels } from '@/lib/formatacao'
import { methods, type Method } from '@/types'
import { itemsFor, total } from '@/lib/calculos'
import { useCart, reset } from '@/features/entregas/cart'
import { dispatch } from '@/services/entregaService'
import { notify } from '@/lib/notificacoes'
export default function Payment() {
  const [method, choose] = useState<Method>('DINHEIRO'),
    [paid, set] = useState(0),
    [driver, assign] = useState('')
  const { cart, client } = useCart(),
    clients = useRows('clientes'),
    products = useRows('produtos'),
    users = useRows('emailsPermitidos')
  const customer = clients.rows.find((r) => r.id === client),
    drivers = users.rows.filter((p) => p.ativo && p.perfil === 'ENTREGADOR')
  const selected =
    drivers.find((d) => d.email === driver) ?? (drivers.length === 1 ? drivers[0] : undefined)
  const items = itemsFor(products.rows, cart, customer?.precosEspeciais, method),
    sum = total(items),
    given = method === 'DINHEIRO' ? paid : 0,
    invalid = given > 0 && given < sum
  return (
    <Page title="3 de 3 • Pagamento" sources={[clients, products, users]}>
      <Choice values={methods} value={method} onChange={choose} labels={labels} />
      {method === 'DINHEIRO' && (
        <>
          <Amount label="Troco para quanto? Zero para valor exato" value={paid} onChange={set} />
          <Line bold color={invalid ? c.error : c.primary}>
            {invalid ? 'Valor menor que o total' : 'Troco ' + money(given ? given - sum : 0)}
          </Line>
        </>
      )}
      <Card>
        <Line bold size={24}>
          {customer?.nome}
        </Line>
        <Line>{customer?.endereco}</Line>
        <Line color={c.error}>{customer?.avisoEspecial}</Line>
        <Items items={items} />
        <Line size={24} bold>
          Total {money(sum)}
        </Line>
      </Card>
      <Line bold>Entregador</Line>
      {!drivers.length && <Line>Libere um entregador em Usuários.</Line>}
      {drivers.map((d) => (
        <Button
          key={d.id}
          title={d.nome + ' • ' + d.email}
          kind={selected?.id === d.id ? 'accent' : 'light'}
          onPress={() => assign(d.email)}
        />
      ))}
      <Button
        title="Confirmar e enviar"
        disabled={!customer || !sum || !selected || invalid}
        confirm={
          money(sum) +
          ' • ' +
          labels[method] +
          ' para ' +
          customer?.nome +
          ' com ' +
          selected?.nome +
          '? O estoque será baixado.'
        }
        onPress={async () => {
          if (!selected || !customer) return
          await dispatch(client, cart, method, given, selected.email, items, customer.endereco)
          reset()
          if (router.canDismiss()) router.dismissAll()
          router.replace('/(admin)/inicio')
          try {
            await notify(selected.email)
          } catch {
            Alert.alert(
              'Entrega salva sem alerta',
              'Confira a fila com o entregador. Reenvie o alerta em Entregas, sem repetir a venda.',
            )
          }
        }}
      />
    </Page>
  )
}

import { router } from 'expo-router'
import { Page, Card, Button, Line, c } from '@/components/BotaoGrande'
import Search from '@/components/BuscaCliente'
import Badge from '@/components/BadgeStatus'
import { Items } from '@/components/CardEntrega'
import { useRows, ensure } from '@/lib/firebase'
import { useCart, select, replace } from '@/features/entregas/cart'
export default function Client() {
  const list = useRows('clientes'),
    orders = useRows('entregas'),
    products = useRows('produtos'),
    { client, cart, counter } = useCart()
  const customer = list.rows.find((r) => r.id === client)
  const last = orders.rows
    .filter((o) => o.clienteId === client && o.status !== 'CANCELADA')
    .sort((a, b) => b.criadoEm?.toMillis() - a.criadoEm?.toMillis())[0]
  return (
    <Page title="2 de 3 • Cliente" sources={[list, orders, products]}>
      {counter && (
        <Button
          title="Continuar sem cliente"
          onPress={() => {
            select('')
            router.push('/(admin)/nova-entrega/pagamento')
          }}
        />
      )}
      {customer ? (
        <Card>
          <Line size={24} bold>
            {customer.nome}
          </Line>
          <Line>{customer.endereco}</Line>
          {!!customer.avisoEspecial && (
            <Line color={c.error} bold>
              {customer.avisoEspecial}
            </Line>
          )}
          {Object.keys(customer.precosEspeciais).some((k) => cart[k]) && (
            <Badge text="Preço especial" />
          )}
          {last && (
            <>
              <Line bold>Último pedido</Line>
              <Items items={last.itens} />
              <Button
                kind="light"
                title="Repetir último pedido"
                onPress={() => {
                  ensure(
                    last.itens.every((i) =>
                      products.rows.some((p) => p.ativo && p.id === i.produtoId),
                    ),
                    'Há produtos inativos. Escolha novamente.',
                  )
                  replace(
                    Object.fromEntries(
                      last.itens.map((i) => [i.opcao || i.produtoId, i.quantidade]),
                    ),
                  )
                  router.push('/(admin)/nova-entrega/pagamento')
                }}
              />
            </>
          )}
          <Button
            title="Escolher pagamento"
            onPress={() => router.push('/(admin)/nova-entrega/pagamento')}
          />
          <Button kind="light" title="Trocar cliente" onPress={() => select('')} />
        </Card>
      ) : (
        <Search rows={list.rows} select={select} />
      )}
    </Page>
  )
}

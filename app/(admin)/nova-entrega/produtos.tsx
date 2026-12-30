import { View } from 'react-native'
import { router } from 'expo-router'
import { Page, Card, Button, Line } from '@/components/BotaoGrande'
import { Step } from '@/components/SeletorQuantidade'
import { useRows } from '@/lib/firebase'
import { useCart, replace } from '@/features/entregas/cart'
import { money } from '@/lib/formatacao'
import { itemsFor, total } from '@/lib/calculos'
export default function Products() {
  const list = useRows('produtos'),
    { cart } = useCart()
  const rows = list.rows.filter((p) => p.ativo).sort((a, b) => a.ordemExibicao - b.ordemExibicao)
  const sum = total(itemsFor(rows, cart))
  return (
    <Page title="1 de 3 • Produtos" sources={[list]}>
      {!rows.length && <Line>Cadastre produtos ativos no balcão.</Line>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {rows.map((p) => {
          const n = cart[p.id] || 0,
            adjust = (v: number) => replace({ ...cart, [p.id]: v })
          return (
            <View key={p.id} style={{ flexBasis: '48%', flexGrow: 1, minWidth: 158 }}>
              <Card>
                <Button
                  title={p.nome + '\n' + money(p.precoCentavos)}
                  kind={n ? 'accent' : 'light'}
                  disabled={n >= 9999}
                  onPress={() => adjust(n + 1)}
                />
                {n > 0 && <Step value={n} onChange={adjust} />}
              </Card>
            </View>
          )
        })}
      </View>
      <Line bold size={24}>
        Total {money(sum)}
      </Line>
      <Button
        title="Enviar para entregador"
        disabled={!sum}
        onPress={() => router.push('/(admin)/nova-entrega/cliente')}
      />
    </Page>
  )
}

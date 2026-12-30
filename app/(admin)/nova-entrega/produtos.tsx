import { useState } from 'react'
import { View, Pressable } from 'react-native'
import { router } from 'expo-router'
import { Page, Button, Row, Line, Card, c } from '@/components/BotaoGrande'
import { ProductArt } from '@/components/Marca'
import { useRows } from '@/lib/firebase'
import { useCart, replace } from '@/features/entregas/cart'
import { money } from '@/lib/formatacao'
import { pile, buildItems, total } from '@/lib/calculos'
const groups: Record<string, string> = {
  'base-1': 'Água 20L',
  'base-3': 'Água 10L',
  'base-6': 'Pacote 1,5L',
  'base-7': 'Pacote 1,5L',
  'base-8': 'Pacote 500ml',
  'base-9': 'Pacote 500ml',
  'base-10': 'Pacote 500ml',
  'base-13': 'Carvão',
  'base-14': 'Carvão',
}
export default function Products() {
  const list = useRows('produtos'),
    { cart, counter, edit } = useCart(),
    [focus, set] = useState('')
  const rows = list.rows.filter((p) => p.ativo).sort((a, b) => a.ordemExibicao - b.ordemExibicao)
  const options = rows
    .filter((p) => !['base-4', 'base-5'].includes(p.id))
    .flatMap((p) => {
      const id = p.grupo || pile(p.id),
        group = groups[id] || p.nome
      const full = rows.find(
        (x) => x.id === (id === 'base-1' ? 'base-4' : id === 'base-3' ? 'base-5' : ''),
      )
      const option = {
        group,
        key: p.id,
        name: p.nome,
        price: p.precoCentavos,
        count: p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade,
      }
      return full
        ? [
            { ...option, name: 'Troca • ' + p.nome },
            {
              ...option,
              key: full.id + ':' + p.id,
              name: 'Completo • ' + p.nome,
              price: full.precoCentavos,
            },
          ]
        : [option]
    })
  let sum = 0,
    error = ''
  try {
    sum = total(buildItems(rows, cart))
  } catch {
    error = 'Revise o pedido. Um produto está indisponível.'
  }
  const change = (key: string, n: number) => replace({ ...cart, [key]: Math.max(0, n) })
  return (
    <Page
      title={counter ? 'Venda no balcão' : edit ? 'Editar pedido' : 'Nova entrega'}
      sources={[list]}
      footer={
        <View style={{ padding: 16, backgroundColor: 'white' }}>
          <Button
            disabled={!sum}
            title={money(sum) + '  •  Continuar'}
            onPress={() =>
              router.push(
                edit ? '/(admin)/nova-entrega/pagamento' : '/(admin)/nova-entrega/cliente',
              )
            }
          />
        </View>
      }
    >
      {!!error && <Button title={error + ' Limpar'} onPress={() => replace({})} />}
      {!options.length && <Line>Cadastre produtos ativos.</Line>}
      {!!focus && <Button kind="light" title="Voltar aos produtos" onPress={() => set('')} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {!focus &&
          [...new Set(options.map((o) => o.group))].map((g) => {
            const all = options.filter((o) => o.group === g),
              n = all.reduce((s, o) => s + (cart[o.key] || 0), 0)
            return (
              <Pressable
                accessibilityRole="button"
                key={g}
                style={({ pressed }) => ({
                  width: '48%',
                  padding: 12,
                  borderRadius: 16,
                  backgroundColor: pressed ? '#CCE7FF' : 'white',
                  borderWidth: 2,
                  borderColor: n ? c.primary : 'white',
                })}
                onPress={() => (all.length === 1 ? change(all[0].key, n + 1) : set(g))}
              >
                <ProductArt name={g} size={80} />
                <Line bold>
                  {g}
                  {n ? ' × ' + n : ''}
                </Line>
                <Line color={c.primary}>
                  {all.length > 1 ? 'Desde ' : ''}
                  {money(Math.min(...all.map((o) => o.price)))}
                </Line>
              </Pressable>
            )
          })}
      </View>
      {options
        .filter((o) => (focus ? focus === o.group : cart[o.key]))
        .map((o) => {
          const n = cart[o.key] || 0
          return (
            <Card key={o.key}>
              <Line bold>
                {o.name} • {money(o.price)}
              </Line>
              <Line>{o.count} em estoque</Line>
              <Row>
                <Button kind="light" title="−" onPress={() => change(o.key, n - 1)} />
                <Line size={26} bold>
                  {n}
                </Line>
                <Button title="+" onPress={() => change(o.key, n + 1)} />
              </Row>
              <Row>
                {[1, 2, 3, 5, 10].map((v) => (
                  <Pressable
                    accessibilityRole="button"
                    key={v}
                    style={{
                      padding: 12,
                      minWidth: 44,
                      backgroundColor: '#E3F1FF',
                      borderRadius: 12,
                    }}
                    onPress={() => change(o.key, v)}
                  >
                    <Line bold>{v}</Line>
                  </Pressable>
                ))}
              </Row>
            </Card>
          )
        })}
    </Page>
  )
}

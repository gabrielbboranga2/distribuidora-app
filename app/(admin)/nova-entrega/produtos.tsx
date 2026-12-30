import { View, Pressable, ScrollView, useWindowDimensions } from 'react-native'
import { useState } from 'react'
import { router } from 'expo-router'
import { Minus, Plus } from 'lucide-react-native'
import { Page, Button, Line, Row, c } from '@/components/BotaoGrande'
import { ProductArt, category } from '@/components/Marca'
import { useRows } from '@/lib/firebase'
import { useCart, replace } from '@/features/entregas/cart'
import { money } from '@/lib/formatacao'
import { itemsFor, total } from '@/lib/calculos'
export default function Products() {
  const list = useRows('produtos'),
    { cart } = useCart(),
    [group, choose] = useState('Todos')
  const rows = list.rows.filter((p) => p.ativo).sort((a, b) => a.ordemExibicao - b.ordemExibicao)
  const items = itemsFor(rows, cart),
    sum = total(items),
    units = items.reduce((s, i) => s + i.quantidade, 0)
  const { width, fontScale } = useWindowDimensions()
  return (
    <Page
      title="1 de 3 • Produtos"
      sources={[list]}
      footer={
        <View
          style={{
            gap: 8,
            padding: 16,
            backgroundColor: 'white',
            borderTopWidth: 1,
            borderColor: '#D9E4F2',
          }}
        >
          <Row>
            <Line>
              {units} {units === 1 ? 'unidade' : 'unidades'}
            </Line>
            <Line size={24} bold>
              {money(sum)}
            </Line>
          </Row>
          <Button
            title="Enviar para entregador"
            disabled={!sum}
            onPress={() => router.push('/(admin)/nova-entrega/cliente')}
          />
        </View>
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {['Todos', ...new Set(rows.map((p) => category(p.nome)))].map((g) => (
          <Pressable
            key={g}
            accessibilityRole="button"
            accessibilityState={{ selected: group === g }}
            onPress={() => choose(g)}
            style={{
              borderRadius: 24,
              paddingHorizontal: 18,
              paddingVertical: 12,
              backgroundColor: group === g ? c.text : 'white',
            }}
          >
            <Line bold size={16} color={group === g ? 'white' : c.text}>
              {g}
            </Line>
          </Pressable>
        ))}
      </ScrollView>
      {!rows.length && <Line>Cadastre produtos ativos no balcão.</Line>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {rows
          .filter((p) => group === 'Todos' || category(p.nome) === group)
          .map((p) => {
            const n = cart[p.id] || 0,
              stock = p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade
            const max = p.controlaEstoque ? Math.min(stock, 9999) : 9999
            const adjust = (v: number) => replace({ ...cart, [p.id]: v })
            return (
              <View
                key={p.id}
                style={{
                  width: width < 350 || fontScale > 1.25 ? '100%' : width >= 600 ? '31%' : '48%',
                  padding: 10,
                  borderRadius: 20,
                  backgroundColor: 'white',
                  borderWidth: 1.5,
                  borderColor: n ? c.primary : '#DEE8F4',
                  gap: 6,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    'Adicionar ' +
                    p.nome +
                    ', ' +
                    money(p.precoCentavos) +
                    ', ' +
                    stock +
                    ' disponíveis'
                  }
                  disabled={n >= max}
                  onPress={() => adjust(n + 1)}
                  style={({ pressed }) => ({ flexGrow: 1, gap: 4, opacity: pressed ? 0.7 : 1 })}
                >
                  <View
                    style={{
                      backgroundColor: category(p.nome) === 'Gás' ? '#FFF2E0' : '#EDF6FF',
                      borderRadius: 14,
                      alignItems: 'center',
                      padding: 4,
                    }}
                  >
                    <ProductArt name={p.nome} size={92} />
                  </View>
                  <Line bold size={17}>
                    {p.nome}
                  </Line>
                  <Line bold size={21} color={c.primary}>
                    {money(p.precoCentavos)}
                  </Line>
                  <Line size={15} color={stock ? c.disabled : c.error}>
                    {stock ? 'Disponível • ' + stock : 'Sem estoque'}
                  </Line>
                </Pressable>
                {n > 0 ? (
                  <Row>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={'Retirar ' + p.nome}
                      style={{ padding: 12 }}
                      onPress={() => adjust(n - 1)}
                    >
                      <Minus color={c.primary} />
                    </Pressable>
                    <Line bold>{n}</Line>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={'Adicionar mais ' + p.nome}
                      style={{ padding: 12 }}
                      disabled={n >= max}
                      onPress={() => adjust(n + 1)}
                    >
                      <Plus color={n >= max ? c.disabled : c.primary} />
                    </Pressable>
                  </Row>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      max
                        ? adjust(1)
                        : router.push({
                            pathname: '/(admin)/entrada-estoque',
                            params: { produto: p.id },
                          })
                    }
                    style={{
                      minHeight: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: max ? c.primary : '#EDF3FA',
                      borderRadius: 12,
                    }}
                  >
                    <Line size={16} bold color={max ? 'white' : c.primary}>
                      {max ? '+ Adicionar' : 'Dar entrada'}
                    </Line>
                  </Pressable>
                )}
              </View>
            )
          })}
      </View>
    </Page>
  )
}

import { Directions } from './IrAoDestino'
import { ProductArt } from './Marca'
import { View } from 'react-native'
import { MapPin } from 'lucide-react-native'
import type { ReactNode } from 'react'
import type { Item, RouteOrder } from '@/types'
import { Card, Line, Row, c } from './BotaoGrande'
import { money, labels } from '@/lib/formatacao'
export function Items({ items }: { items: Item[] }) {
  return (
    <>
      {items.map((i) => (
        <Row key={i.produtoId}>
          <ProductArt name={i.nome} size={40} />
          <Line>
            {i.quantidade} × {i.nome}
          </Line>
          <Line bold>{money(i.subtotalCentavos)}</Line>
        </Row>
      ))}
    </>
  )
}
export default function Ticket({
  order: o,
  navigate = false,
  children,
}: {
  navigate?: boolean
  order: RouteOrder
  children?: ReactNode
}) {
  return (
    <Card>
      <Line size={24} bold>
        {o.clienteNome}
      </Line>
      <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 8 }}>
        <MapPin color={c.primary} size={22} />
        <Line>{o.clienteEndereco}</Line>
      </View>
      {navigate && <Directions address={o.clienteEndereco} />}
      <Items items={o.itens} />
      <View
        style={{
          marginVertical: 8,
          borderColor: c.line,
          borderWidth: 1,
          borderStyle: 'dashed',
          height: 1,
        }}
      />
      <Row>
        <Line bold>{labels[o.formaPagamento]}</Line>
        <Line size={24} color={c.primary} bold>
          {money(o.totalCentavos)}
        </Line>
      </Row>
      {o.formaPagamento === 'DINHEIRO' && (
        <Line bold>
          {o.trocoParaCentavos ? 'Para ' + money(o.trocoParaCentavos) + ' • ' : ''}Troco{' '}
          {money(o.trocoCentavos)}
        </Line>
      )}
      {children}
    </Card>
  )
}

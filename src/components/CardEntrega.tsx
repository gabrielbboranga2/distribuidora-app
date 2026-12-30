import { parts } from '@/lib/calculos'
import { Pix } from './Pix'
import { Contact, Directions } from './IrAoDestino'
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
        <Row key={i.opcao || i.produtoId}>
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
      {!o.clienteEndereco && o.canal !== 'BALCAO' && (
        <View style={{ backgroundColor: '#FFE881', padding: 12 }}>
          <Line bold>Sem endereço informado</Line>
        </View>
      )}
      {!!o.numero && (
        <Line size={36} bold>
          Nº {o.numero}
        </Line>
      )}
      <Line>{o.referencia}</Line>
      {o.urgente && (
        <Line bold color={c.error}>
          URGENTE
        </Line>
      )}
      {navigate && (
        <>
          <Directions address={o.clienteEndereco} lat={o.lat} lng={o.lng} />
          {!!o.telefone && <Contact phone={o.telefone} />}
        </>
      )}
      <Items items={o.itens} />
      {'desconto' in o && typeof o.desconto === 'number' && o.desconto > 0 && (
        <Line bold>Desconto • {money(o.desconto)}</Line>
      )}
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
        <Line bold>
          {o.totalCentavos
            ? Object.entries(parts(o))
                .filter(([, v]) => v)
                .map(([k, v]) => labels[k as keyof typeof labels] + ' ' + money(v))
                .join(' • ')
            : 'Troca sem cobrança'}
        </Line>
        <Line size={24} color={c.primary} bold>
          {money(o.totalCentavos)}
        </Line>
      </Row>
      {!!parts(o).DINHEIRO && (
        <Line bold>
          {o.trocoParaCentavos ? 'Para ' + money(o.trocoParaCentavos) + ' • ' : ''}Troco{' '}
          {money(o.trocoCentavos)}
        </Line>
      )}
      {navigate && !!o.pix && <Pix code={o.pix} phone={o.telefone} />}
      {children}
    </Card>
  )
}

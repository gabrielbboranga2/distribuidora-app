import { router } from 'expo-router'
import { Pressable, View, Image } from 'react-native'
import { Page, Line, Button, Row, c } from '@/components/BotaoGrande'
import { Header } from '@/components/Marca'
import { useRows } from '@/lib/firebase'
import { Agenda } from '@/features/entregas/Agenda'
import { Forecast } from '@/features/estoque/Forecast'
import { Chat } from '@/features/entregas/Chat'
import { parts } from '@/lib/calculos'
import { reset } from '@/features/entregas/cart'
import { money, day } from '@/lib/formatacao'
import {
  Truck,
  Users,
  Wallet,
  Package,
  ClipboardCheck,
  Tags,
  UserCog,
  Plus,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react-native'
const tools = [
  ['clientes', 'Clientes e fiado', Users],
  ['caixa', 'Caixa do dia', Wallet],
  ['estoque', 'Estoque', Package],
  ['produtos-admin', 'Produtos', Tags],
  ['fechamento', 'Fechamento', ClipboardCheck],
  ['usuarios', 'Usuários', UserCog],
] as const
export default function Home() {
  const drivers = useRows('emailsPermitidos')
  const orders = useRows('entregas')
  const pending = orders.rows.filter((o) => o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO')
  const waiting = orders.rows.filter((o) => o.status === 'PENDENTE').length,
    transit = orders.rows.filter((o) => o.status === 'A_CAMINHO').length
  return (
    <Page home title="">
      <Header />
      <View
        style={{
          backgroundColor: c.text,
          borderRadius: 26,
          padding: 20,
          gap: 14,
          overflow: 'hidden',
        }}
      >
        <Image
          source={require('../../src/constants/marca.png')}
          style={{
            width: 205,
            height: 205,
            position: 'absolute',
            right: -54,
            top: -35,
            opacity: 0.25,
            transform: [{ rotate: '14deg' }],
          }}
        />
        <Row>
          <Line bold size={16} color="#C9E6FF">
            Balcão
          </Line>
          <Line size={16} color="white">
            {day().split('-').reverse().join('/')}
          </Line>
        </Row>
        <View>
          <Line color="#DAEBFF">Dinheiro com entregadores</Line>
          <Line size={36} bold color="white">
            {orders.loading
              ? '…'
              : orders.error
                ? 'Indisponível'
                : money(pending.reduce((sum, o) => sum + (parts(o).DINHEIRO || 0), 0))}
          </Line>
          <Line size={16} color="#DAEBFF">
            {pending.length} para conferir{orders.cached ? ' • dados locais' : ''}
          </Line>
        </View>
        <Button
          kind="accent"
          title="Nova entrega"
          icon={Plus}
          onPress={() => {
            reset()
            router.push('/(admin)/nova-entrega/produtos')
          }}
        />
        <Button
          title="Venda no balcão"
          kind="light"
          onPress={() => {
            reset(true)
            router.push('/(admin)/nova-entrega/produtos')
          }}
        />
      </View>
      <Button title="Retornos e turnos" onPress={() => router.push('/(admin)/base')} />
      <Agenda />
      <Forecast />
      {orders.error ? <Button title="Tentar sincronizar" onPress={orders.retry} /> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(admin)/entregas')}
        style={({ pressed }) => ({
          backgroundColor: pressed ? '#CADFFB' : '#DFEDFF',
          padding: 16,
          borderRadius: 18,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        })}
      >
        <Truck color={c.primary} size={30} />
        <View style={{ flex: 1 }}>
          <Line bold>Entregas</Line>
          <Line size={16}>
            {orders.loading || orders.error
              ? 'Consultar fila'
              : waiting + ' na fila  •  ' + transit + ' a caminho'}
          </Line>
        </View>
        <ChevronRight color={c.primary} />
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {tools.map(([path, title, Icon]) => (
          <Pressable
            key={path}
            accessibilityRole="button"
            onPress={() => router.push('/(admin)/' + path)}
            style={({ pressed }) => ({
              flexBasis: '46%',
              flexGrow: 1,
              backgroundColor: pressed ? '#E0EFFF' : 'white',
              borderWidth: 1,
              borderColor: '#DFE8F4',
              padding: 16,
              borderRadius: 20,
              gap: 14,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Row>
              <Icon color={c.primary} size={26} />
              <ArrowUpRight color="#7285A3" size={17} />
            </Row>
            <Line bold>{title}</Line>
          </Pressable>
        ))}
      </View>
      {drivers.rows
        .filter((d) => d.ativo && d.perfil === 'ENTREGADOR')
        .map((d) => (
          <Chat admin driver={d.email} key={d.id} />
        ))}
      <Button
        kind="light"
        title="Ajuda e cópias de segurança"
        onPress={() => router.push('/(admin)/ajuda')}
      />
    </Page>
  )
}

import { router } from 'expo-router'
import { Page, Line, Button, Card } from '@/components/BotaoGrande'
import { logout } from '@/services/authService'
import { useRows } from '@/lib/firebase'
import { reset } from '@/features/entregas/cart'
import { money } from '@/lib/formatacao'
import {
  Truck,
  Users,
  Wallet,
  Package,
  ClipboardCheck,
  Tags,
  UserCog,
  PlusCircle,
  LogOut,
} from 'lucide-react-native'
const icons = {
  entregas: Truck,
  clientes: Users,
  caixa: Wallet,
  estoque: Package,
  fechamento: ClipboardCheck,
  'produtos-admin': Tags,
  usuarios: UserCog,
}
const links = {
  entregas: 'Entregas',
  clientes: 'Clientes e fiado',
  caixa: 'Caixa do dia',
  estoque: 'Estoque',
  fechamento: 'Fechamento',
  'produtos-admin': 'Produtos',
  usuarios: 'Usuários',
}
export default function Home() {
  const orders = useRows('entregas')
  const pending = orders.rows.filter((o) => o.status === 'ENTREGUE_AGUARDANDO_DINHEIRO')
  return (
    <Page home title="Balcão">
      <Button
        title="Nova entrega"
        icon={PlusCircle}
        kind="accent"
        onPress={() => {
          reset()
          router.push('/(admin)/nova-entrega/produtos')
        }}
      />
      <Card>
        <Line bold>Dinheiro com entregadores</Line>
        <Line bold size={32}>
          {orders.loading
            ? 'Consultando…'
            : orders.error || money(pending.reduce((s, o) => s + o.totalCentavos, 0))}
        </Line>
        <Line>
          {pending.length} aguardando conferência {orders.cached ? '• dados locais' : ''}
        </Line>
      </Card>
      {Object.entries(links).map(([path, title]) => (
        <Button
          key={path}
          icon={icons[path as keyof typeof icons]}
          title={title}
          kind={path === 'entregas' ? 'primary' : 'light'}
          onPress={() => router.push('/(admin)/' + path)}
        />
      ))}
      <Button title="Sair" icon={LogOut} kind="light" onPress={logout} />
    </Page>
  )
}

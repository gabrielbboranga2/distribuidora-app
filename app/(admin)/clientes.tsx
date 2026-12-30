import { router } from 'expo-router'
import Search from '@/components/BuscaCliente'
import { Page } from '@/components/BotaoGrande'
import { useRows } from '@/lib/firebase'
export default function Clients() {
  const list = useRows('clientes')
  return (
    <Page title="Clientes" sources={[list]}>
      <Search rows={list.rows} select={(id) => router.push('/(admin)/cliente/' + id)} />
    </Page>
  )
}

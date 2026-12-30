import { Redirect } from 'expo-router'
import { useSession } from '@/stores/sessaoStore'
export default function Index() {
  const { permit, waiting } = useSession()
  return (
    <Redirect
      href={
        !waiting
          ? '/login'
          : !permit
            ? '/aguardando-liberacao'
            : permit.perfil === 'ADMINISTRACAO'
              ? '/(admin)/inicio'
              : '/(entregador)/inicio'
      }
    />
  )
}

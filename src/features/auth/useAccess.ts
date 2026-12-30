import { getItem, setItem } from 'expo-secure-store'
import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from '@react-native-firebase/auth'
import { onSnapshot } from '@react-native-firebase/firestore'
import { auth, ref } from '@/lib/firebase'
import { syncUser } from '@/services/usuarioService'
import { exit, useSession } from '@/stores/sessaoStore'
import type { Permit } from '@/types'

type Status = 'boot' | 'checking' | 'retry' | 'done'

export function useAccess() {
  const [state, show] = useState<Status>('boot')
  const [attempt, retry] = useState(0)
  const revision = useSession((s) => s.revision)
  useEffect(() => {
    let active = true
    let stop: () => void = () => {}

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!active) return
      stop()
      const restoring = !useSession.getState().manual
      useSession.setState({ manual: false })
      if (!user) {
        exit()
        show('done')
        return
      }
      const address = user.email?.toLowerCase()
      useSession.setState({ waiting: true, permit: undefined, ready: false })
      if (!address || !user.emailVerified) {
        show('done')
        return
      }
      show('checking')
      let current = true,
        delay: ReturnType<typeof setTimeout> | undefined
      const valid = () => active && current && auth.currentUser?.uid === user.uid
      let cached: Permit | undefined
      const deadline = setTimeout(() => {
        if (!valid()) return
        if (
          restoring &&
          cached?.ativo &&
          cached.email === address &&
          getItem('role.' + user.uid) === cached.perfil &&
          Date.now() - Number(getItem('verified.' + user.uid)) < 86400000
        ) {
          useSession.setState({ permit: cached, ready: true })
          show('done')
        } else show('retry')
      }, 5000)
      const off = onSnapshot(
        ref('emailsPermitidos', address),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!valid() || snapshot.metadata.hasPendingWrites) return
          if (snapshot.metadata.fromCache) {
            cached = snapshot.data() as Permit | undefined
            return
          }
          clearTimeout(deadline)
          const p = snapshot.data() as Permit | undefined
          if (
            !p?.ativo ||
            !['ADMINISTRACAO', 'ENTREGADOR'].includes(p.perfil) ||
            p.email !== address
          ) {
            if (p && !p.ativo) void signOut(auth)
            clearTimeout(delay)
            useSession.setState({ permit: undefined, ready: false })
            show('done')
            return
          }
          const last = useSession.getState().permit,
            key = 'role.' + user.uid,
            previous = getItem(key)
          if (restoring && previous && previous !== p.perfil) {
            void signOut(auth)
            return
          }
          setItem('verified.' + user.uid, String(Date.now()))
          setItem(key, p.perfil)
          if (last && last.perfil !== p.perfil) {
            useSession.setState({ permit: undefined, ready: false })
            void signOut(auth)
            return
          }
          if (last?.perfil === p.perfil && last.nome === p.nome) return
          clearTimeout(delay)
          useSession.setState({ permit: p, ready: restoring || !!last })
          show('done')
          if (!restoring && !last)
            delay = setTimeout(() => {
              if (valid()) useSession.setState({ ready: true })
            }, 2000)
          syncUser(p).catch(() => {
            if (valid() && useSession.getState().permit === p) {
              useSession.setState({ permit: undefined, ready: false })
              show('retry')
            }
          })
        },
        () => {
          if (!valid()) return
          clearTimeout(deadline)
          clearTimeout(delay)
          useSession.setState({ permit: undefined, ready: false })
          show('retry')
        },
      )
      stop = () => {
        current = false
        clearTimeout(deadline)
        clearTimeout(delay)
        off()
      }
    })
    return () => {
      active = false
      stop()
      unsubscribe()
    }
  }, [revision, attempt])
  return {
    state,
    recheck: () => {
      show('checking')
      retry((n) => n + 1)
    },
  }
}

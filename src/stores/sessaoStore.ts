import { create } from 'zustand'
import type { Permit } from '@/types'
type Session = {
  manual?: boolean
  permit?: Permit
  waiting: boolean
  ready: boolean
  revision?: number
}
export const useSession = create<Session>(() => ({ waiting: false, ready: false }))
export const exit = () =>
  useSession.setState(
    { permit: undefined, waiting: false, ready: false, revision: undefined },
    true,
  )

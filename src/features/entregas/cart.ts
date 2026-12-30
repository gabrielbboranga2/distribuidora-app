import { create } from 'zustand'
import type { Counts } from '@/types'
const initial = { cart: {} as Counts, client: '', counter: false, edit: '' }
export const useCart = create(() => initial)
export const reset = (counter = false) => useCart.setState({ ...initial, counter })
export const select = (client: string) => useCart.setState({ client })
export const replace = (cart: Counts) => useCart.setState({ cart })

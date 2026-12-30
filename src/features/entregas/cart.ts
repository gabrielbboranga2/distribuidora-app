import { create } from 'zustand'
import type { Counts } from '@/types'
export const useCart = create<{ cart: Counts; client: string }>(() => ({ cart: {}, client: '' }))
export const reset = () => useCart.setState({ cart: {}, client: '' })
export const select = (client: string) => useCart.setState({ client })
export const replace = (cart: Counts) => useCart.setState({ cart })

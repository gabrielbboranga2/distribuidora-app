import { Pending } from '@/lib/offline'
import { Stack } from 'expo-router'
export default function Layout() {
  return (
    <>
      <Pending />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  )
}

import { Linking } from 'react-native'
import { Navigation } from 'lucide-react-native'
import { Button } from './BotaoGrande'
export function Directions({ address }: { address: string }) {
  async function open() {
    const destination = encodeURIComponent(address.trim())
    try {
      await Linking.openURL('google.navigation:q=' + destination + '&mode=d')
    } catch {
      try {
        await Linking.openURL(
          'https://www.google.com/maps/dir/?api=1&destination=' +
            destination +
            '&travelmode=driving&dir_action=navigate',
        )
      } catch {
        throw new Error(
          'Não foi possível abrir o mapa. Confira o endereço e o navegador do celular.',
        )
      }
    }
  }
  return <Button title="VAMOS" icon={Navigation} onPress={open} disabled={!address.trim()} />
}

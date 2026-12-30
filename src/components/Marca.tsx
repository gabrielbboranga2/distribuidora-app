import { Image, Text, View, Pressable } from 'react-native'
import { LogOut, Package } from 'lucide-react-native'
import { colors as c } from '@/constants/cores'
import { normalize } from '@/lib/formatacao'
import { logout } from '@/services/authService'
import { Row } from './BotaoGrande'
export function Brand({ large = false }: { large?: boolean }) {
  const size = large ? 80 : 48
  return (
    <View
      accessible
      accessibilityLabel="Bornelli Água e Gás"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Image source={require('../constants/marca.png')} style={{ width: size, height: size }} />
      <View style={{ flexShrink: 1 }}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontFamily: 'Barlow_900Black',
            color: c.text,
            fontSize: large ? 40 : 25,
            letterSpacing: -1.1,
            includeFontPadding: false,
          }}
        >
          BORNELLI
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontFamily: 'Barlow_700Bold',
            color: c.primary,
            fontSize: large ? 14 : 11,
            letterSpacing: large ? 4 : 1.8,
            includeFontPadding: false,
          }}
        >
          ÁGUA E GÁS
        </Text>
      </View>
    </View>
  )
}
export function Header() {
  return (
    <Row>
      <Brand />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sair da conta"
        onPress={logout}
        style={({ pressed }) => ({
          backgroundColor: pressed ? '#DAE9FA' : 'white',
          borderRadius: 24,
          padding: 13,
        })}
      >
        <LogOut size={22} color={c.text} />
      </Pressable>
    </Row>
  )
}
export function category(name: string) {
  const n = normalize(name)
  return /gas p|^p13|^p45|botij/.test(n)
    ? 'Gás'
    : /pacote|garrafa/.test(n)
      ? 'Pacotes'
      : /agua|galao/.test(n)
        ? 'Água'
        : 'Outros'
}
export function ProductArt({ name, size = 64 }: { name: string; size?: number }) {
  const n = normalize(name)
  const image =
    category(n) === 'Gás'
      ? n.includes('45')
        ? require('../constants/p45.png')
        : require('../constants/p13.png')
      : category(n) === 'Pacotes'
        ? require('../constants/pacote.png')
        : category(n) === 'Água'
          ? n.includes('10')
            ? require('../constants/agua10.png')
            : n.includes('5')
              ? require('../constants/agua5.png')
              : require('../constants/agua20.png')
          : n.includes('carvao')
            ? require('../constants/carvao.png')
            : n.includes('copo')
              ? require('../constants/copos.png')
              : null
  return image ? (
    <Image
      accessible={false}
      source={image}
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  ) : (
    <Package size={size * 0.7} color={c.primary} />
  )
}

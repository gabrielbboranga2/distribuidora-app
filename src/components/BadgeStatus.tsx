import { View } from 'react-native'
import { Line, c } from './BotaoGrande'
export default function Badge({ text }: { text: string }) {
  return (
    <View
      style={{ backgroundColor: c.accent, padding: 8, borderRadius: 8, alignSelf: 'flex-start' }}
    >
      <Line bold size={16}>
        {text}
      </Line>
    </View>
  )
}

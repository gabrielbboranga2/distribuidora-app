import QRCode from 'react-native-qrcode-svg'
import { Text, View, Alert } from 'react-native'
import { setStringAsync } from 'expo-clipboard'
import { Button } from './BotaoGrande'
import { whatsapp } from './IrAoDestino'
export function Pix({ code, phone }: { code: string; phone?: string }) {
  return (
    <View style={{ padding: 16, gap: 12, alignItems: 'center', backgroundColor: 'white' }}>
      <QRCode value={code} size={192} />
      <Text selectable>{code}</Text>
      <Button
        title="Copiar Pix"
        onPress={async () => {
          await setStringAsync(code)
          Alert.alert('Pix copiado')
        }}
      />
      <Button kind="light" title="Enviar Pix no WhatsApp" onPress={() => whatsapp(phone, code)} />
    </View>
  )
}

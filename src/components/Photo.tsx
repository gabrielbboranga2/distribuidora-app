import * as Picker from 'expo-image-picker'
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'
import { Image } from 'react-native'
import { Button } from './BotaoGrande'
import { ensure } from '@/lib/firebase'
export function Photo({ value, onChange }: { value: string; onChange?: (v: string) => void }) {
  return (
    <>
      {!!value && (
        <Image
          source={{ uri: 'data:image/jpeg;base64,' + value }}
          style={{ width: '100%', height: 180 }}
          resizeMode="contain"
        />
      )}
      {onChange && (
        <Button
          kind="light"
          title={value ? 'Trocar foto' : 'Anexar foto opcional'}
          onPress={async () => {
            const picked = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] })
            if (picked.canceled) return
            const asset = picked.assets[0]
            const photo = await manipulateAsync(
              asset.uri,
              [{ resize: asset.width > asset.height ? { width: 900 } : { height: 900 } }],
              { format: SaveFormat.JPEG, compress: 0.65, base64: true },
            )
            ensure(
              photo.base64 && photo.base64.length < 850000,
              'Foto grande demais. Escolha outra imagem.',
            )
            onChange(photo.base64)
          }}
        />
      )}
    </>
  )
}

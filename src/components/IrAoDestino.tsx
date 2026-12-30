import { Linking } from 'react-native'
import { Button, Row } from './BotaoGrande'
export function whatsapp(phone = '', message = '') {
  const digits = phone.replace(/\D/g, '')
  return Linking.openURL(
    'https://wa.me/' +
      (digits.length === 10 || digits.length === 11 ? '55' : '') +
      digits +
      '?text=' +
      encodeURIComponent(message),
  )
}
export function Contact({ phone }: { phone: string }) {
  return (
    <Row>
      <Button
        title="Ligar"
        onPress={() => Linking.openURL('tel:' + phone.replace(/[^+0-9]/g, ''))}
      />
      <Button kind="light" title="WhatsApp" onPress={() => whatsapp(phone)} />
    </Row>
  )
}
export function Directions({
  address,
  lat,
  lng,
}: {
  address: string
  lat?: number | null
  lng?: number | null
}) {
  const point = lat != null && lng != null ? lat + ',' + lng : ''
  return (
    <>
      {point || address ? (
        <Button
          title="Traçar rota"
          onPress={() =>
            Linking.openURL(
              'https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination=' +
                encodeURIComponent(point || address),
            )
          }
        />
      ) : null}
      {!!point && (
        <Button
          kind="light"
          title="Ver a frente da casa"
          onPress={() =>
            Linking.openURL(
              'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + point,
            )
          }
        />
      )}
    </>
  )
}

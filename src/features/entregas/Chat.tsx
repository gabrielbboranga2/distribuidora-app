import { useState } from 'react'
import { Alert, Linking } from 'react-native'
import {
  addDoc,
  collection,
  updateDoc,
  getDocs,
  query,
  where,
} from '@react-native-firebase/firestore'
import * as Location from 'expo-location'
import { Contact } from '@/components/IrAoDestino'
import { Button, Card, Line, Field, Row } from '@/components/BotaoGrande'
import { db, stamp, ensure, email, ref, useRows } from '@/lib/firebase'
import { push } from '@/lib/notificacoes'
import { dateLabel } from '@/lib/formatacao'
const office = ['Pode sair', 'Passa aqui antes', 'Entrega urgente', 'Cliente ligou, está esperando']
const street = [
  'Cliente não estava',
  'Endereço errado',
  'Sem vazio para trocar',
  'Já estou voltando',
  'Preciso de troco',
  'Moto deu problema',
]
export async function alertPeer(admin: boolean, driver: string, title: string) {
  const list = await getDocs(
    query(
      collection(db, 'contatos'),
      admin ? where('email', '==', driver) : where('perfil', '==', 'ADMINISTRACAO'),
    ),
  )
  const active = list.docs.map((d) => d.data()).filter((d) => d.ativo && d.pushToken)
  ensure(active.length, 'Destinatário sem alertas.')
  await Promise.all(active.map((u) => push(u.pushToken, title)))
}
export function Chat({
  admin = false,
  driver = email(),
  id = '',
}: {
  admin?: boolean
  driver?: string
  id?: string
}) {
  const peers = useRows('contatos', admin ? 'email' : 'perfil', admin ? driver : 'ADMINISTRACAO'),
    messages = useRows('mensagens', 'entregadorEmail', driver),
    [open, toggle] = useState(false),
    [text, set] = useState('')
  const rows = messages.rows
    .filter((m) => m.entregaId === id)
    .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
  const unread = rows.filter((m) => !m.lida && (m.criadoPor === driver) === admin)
  async function send(texto: string) {
    ensure(texto.trim(), 'Escreva a mensagem.')
    await addDoc(collection(db, 'mensagens'), {
      ...stamp(),
      texto,
      entregadorEmail: driver,
      entregaId: id,
      lida: false,
    })
    set('')
    try {
      await alertPeer(admin, driver, 'Nova mensagem • Bornelli')
    } catch {
      Alert.alert('Mensagem salva sem alerta sonoro')
    }
  }
  return (
    <Card>
      {peers.rows
        .filter((p) => p.ativo)
        .map((p) => (
          <Row key={p.id}>
            <Line bold>{p.nome}</Line>
            {!!p.telefone && <Contact phone={p.telefone} />}
          </Row>
        ))}
      {!!(messages.error || peers.error) && <Line>Conversa indisponível. Confira a conexão.</Line>}
      <Button
        kind="light"
        title={
          (open ? 'Fechar conversa' : id ? 'Conversa da entrega' : 'Conversa geral') +
          ' • ' +
          unread.length +
          ' novas'
        }
        onPress={() => toggle(!open)}
      />
      {!admin && !!peers.rows.find((p) => p.ativo && p.telefone) && (
        <Button
          kind="light"
          title="Emergência • ligar e compartilhar posição"
          onPress={async () => {
            const number = peers.rows.find((p) => p.ativo && p.telefone)!.telefone
            try {
              const p = await Location.requestForegroundPermissionsAsync()
              if (p.granted) {
                const { coords } = await Location.getCurrentPositionAsync({
                  accuracy: Location.Accuracy.Balanced,
                })
                void send(
                  'Emergência https://maps.google.com/?q=' +
                    coords.latitude +
                    ',' +
                    coords.longitude,
                ).catch(() => Alert.alert('Não foi possível enviar a posição'))
              } else void send('Emergência • localização indisponível').catch(() => {})
            } finally {
              await Linking.openURL('tel:' + number)
            }
          }}
        />
      )}
      {open && (
        <>
          <Field label="Mensagem" value={text} onChangeText={set} />
          <Button title="Enviar" onPress={() => send(text)} />
          <Row>
            {(admin ? office : street).map((s) => (
              <Button key={s} title={s} kind="light" onPress={() => send(s)} />
            ))}
          </Row>
          {!!unread.length && (
            <Button
              title="Marcar como lidas"
              onPress={() =>
                Promise.all(unread.map((m) => updateDoc(ref('mensagens', m.id), { lida: true })))
              }
            />
          )}
          {!rows.length && <Line>Sem mensagens.</Line>}
          {rows.map((m) => (
            <Line key={m.id}>
              {m.criadoPor === email() ? 'Você' : admin ? 'Entregador' : 'Administração'} •{' '}
              {dateLabel(m.criadoEm)}
              {'\n'}
              {m.texto}
            </Line>
          ))}
        </>
      )}
    </Card>
  )
}

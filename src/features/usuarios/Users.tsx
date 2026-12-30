import { Settings } from './Settings'
import { Alert } from 'react-native'
import { notify } from '@/lib/notificacoes'
import { useState } from 'react'
import { Button, Page, Field, Card, Choice, Line } from '@/components/BotaoGrande'
import { labels } from '@/lib/formatacao'
import { useRows } from '@/lib/firebase'
import { savePermit } from '@/services/usuarioService'
import type { Role } from '@/types'
export default function Users() {
  const list = useRows('emailsPermitidos'),
    devices = useRows('usuarios'),
    [phone, dial] = useState(''),
    [address, set] = useState(''),
    [name, rename] = useState(''),
    [role, choose] = useState<Role>('ENTREGADOR')
  return (
    <Page title="Usuários" sources={[list, devices]}>
      <Settings />
      <Card>
        <Field
          label="Telefone com DDD"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={dial}
        />
        <Field label="Nome" value={name} onChangeText={rename} />
        <Field
          label="E-mail"
          autoCapitalize="none"
          keyboardType="email-address"
          value={address}
          onChangeText={set}
        />
        <Choice
          values={['ADMINISTRACAO', 'ENTREGADOR'] as const}
          value={role}
          labels={labels}
          onChange={choose}
        />
        <Button
          title="Liberar acesso"
          confirm={address + ' • ' + labels[role]}
          onPress={async () => {
            await savePermit(address, name, role, true, phone)
            dial('')
            set('')
            rename('')
          }}
        />
      </Card>
      {list.rows.map((p) => (
        <Card key={p.id}>
          <Line bold>
            {p.nome} • {labels[p.perfil]}
          </Line>
          <Line>
            {p.email} • {p.ativo ? 'Ativo' : 'Inativo'}
          </Line>
          {p.ativo &&
            p.perfil === 'ENTREGADOR' &&
            (devices.rows.some(
              (u) => u.email === p.email && u.ativo && u.perfil === 'ENTREGADOR' && u.pushToken,
            ) ? (
              <>
                <Line>Celular registrado</Line>
                <Button
                  title="Testar notificação"
                  confirm={'Enviar um alerta de teste para ' + p.nome + ' sem criar uma entrega?'}
                  onPress={async () => {
                    await notify(p.email, true)
                    Alert.alert(
                      'Teste aceito pelo Expo',
                      'Confira no celular do entregador se houve som e vibração.',
                    )
                  }}
                />
              </>
            ) : (
              <Line>Sem celular registrado. Entre no app e toque em Ativar alertas.</Line>
            ))}
          <Button
            title="Editar perfil acima"
            kind="light"
            onPress={() => {
              set(p.email)
              rename(p.nome)
              dial(p.telefone || '')
              choose(p.perfil)
            }}
          />
          <Button
            title={p.ativo ? 'Desativar' : 'Reativar'}
            kind="light"
            confirm={'Alterar acesso de ' + p.nome + '?'}
            onPress={() => savePermit(p.email, p.nome, p.perfil, !p.ativo, p.telefone)}
          />
        </Card>
      ))}
    </Page>
  )
}

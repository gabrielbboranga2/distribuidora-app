import { useState } from 'react'
import { Button, Page, Field, Card, Choice, Line } from '@/components/BotaoGrande'
import { labels } from '@/lib/formatacao'
import { useRows } from '@/lib/firebase'
import { savePermit } from '@/services/usuarioService'
import type { Role } from '@/types'
export default function Users() {
  const list = useRows('emailsPermitidos'),
    [address, set] = useState(''),
    [name, rename] = useState(''),
    [role, choose] = useState<Role>('ENTREGADOR')
  return (
    <Page title="Usuários" sources={[list]}>
      <Card>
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
            await savePermit(address, name, role, true)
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
          <Button
            title="Editar perfil acima"
            kind="light"
            onPress={() => {
              set(p.email)
              rename(p.nome)
              choose(p.perfil)
            }}
          />
          <Button
            title={p.ativo ? 'Desativar' : 'Reativar'}
            kind="light"
            confirm={'Alterar acesso de ' + p.nome + '?'}
            onPress={() => savePermit(p.email, p.nome, p.perfil, !p.ativo)}
          />
        </Card>
      ))}
    </Page>
  )
}

import { MapPin } from './Map'
import { usePin } from '@/features/auth/Pin'
import { useRows } from '@/lib/firebase'
import { normalize } from '@/lib/formatacao'
import { useState } from 'react'
import { Card, Button, Field, Line } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { saveClient } from '@/services/clienteService'
import type { Row } from '@/types'
const titles = {
  nome: 'Nome ou apelido',
  apelido: 'Outro apelido',
  rua: 'Rua',
  numero: 'Número',
  bairro: 'Bairro',
  referencia: 'Referência',
  telefone: 'Telefone',
  observacao: 'Observação',
  avisoEspecial: 'Aviso especial',
}
export function Editor({
  client,
  products = [],
  done,
}: {
  client?: Row<'clientes'>
  products?: Row<'produtos'>[]
  done: (id: string) => void
}) {
  const pin = usePin(),
    list = useRows('clientes')
  const [data, set] = useState({
    nome: client?.nome ?? '',
    rua: client?.rua ?? client?.endereco ?? '',
    numero: client?.numero || '',
    bairro: client?.bairro || '',
    referencia: client?.referencia || '',
    apelido: client?.apelido || '',
    lat: client?.lat ?? (null as number | null),
    lng: client?.lng ?? (null as number | null),
    favorito: client?.favorito || false,
    limite: client?.limite || 0,
    telefone: client?.telefone ?? '',
    observacao: client?.observacao ?? '',
    avisoEspecial: client?.avisoEspecial ?? '',
    precosEspeciais: client?.precosEspeciais ?? {},
  })
  const endereco = [data.rua, data.numero, data.bairro].filter(Boolean).join(', '),
    similar = list.rows.find(
      (r) =>
        r.ativo !== false &&
        r.id !== client?.id &&
        ((data.nome.trim().length > 2 && r.nomeBusca.includes(normalize(data.nome))) ||
          (data.telefone && r.telefone === data.telefone)),
    )
  return (
    <Card>
      {similar && (
        <Line bold>
          Cadastro parecido • {similar.nome} {similar.endereco}
        </Line>
      )}
      {(Object.keys(titles) as (keyof typeof titles)[]).map((k) => (
        <Field
          key={k}
          label={titles[k]}
          value={data[k]}
          onChangeText={(v) => set({ ...data, [k]: v })}
        />
      ))}
      <MapPin
        lat={data.lat}
        lng={data.lng}
        address={endereco}
        save={(p) => set({ ...data, ...p })}
      />
      <Button
        kind="light"
        title={data.favorito ? 'Retirar dos favoritos' : 'Favoritar'}
        onPress={() => set({ ...data, favorito: !data.favorito })}
      />
      <Amount
        label="Limite de fiado • zero sem limite"
        value={data.limite}
        onChange={(limite) => set({ ...data, limite })}
      />
      {!!products.length && <Line bold>Preços especiais • zero remove o desconto</Line>}
      {products.map((p) => (
        <Amount
          key={p.id}
          label={p.nome}
          value={data.precosEspeciais[p.id]}
          onChange={(v) => {
            const map = { ...data.precosEspeciais }
            if (v) map[p.id] = v
            else delete map[p.id]
            set({ ...data, precosEspeciais: map })
          }}
        />
      ))}
      {client &&
        JSON.stringify(data.precosEspeciais) !== JSON.stringify(client.precosEspeciais) &&
        pin.field}
      <Button
        title="Salvar cliente"
        confirm={
          similar
            ? 'Já existe ' + similar.nome + '. Salvar mesmo assim?'
            : client
              ? 'Atualizar cadastro e condições comerciais?'
              : undefined
        }
        onPress={async () => {
          if (
            client &&
            JSON.stringify(data.precosEspeciais) !== JSON.stringify(client.precosEspeciais)
          )
            await pin.verify()
          done(await saveClient({ ...data, endereco }, client?.id))
        }}
      />
    </Card>
  )
}

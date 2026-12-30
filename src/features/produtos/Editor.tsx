import { usePin } from '@/features/auth/Pin'
import { useState } from 'react'
import { ProductArt } from '@/components/Marca'
import { Switch } from 'react-native'
import { Choice, Button, Line, Row, Card, Field } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { price, toggle } from '@/services/produtoService'
import { money } from '@/lib/formatacao'
import type { Row as RecordRow } from '@/types'
export function ProductEditor({ p }: { p?: RecordRow<'produtos'> }) {
  const pin = usePin()
  const [open, show] = useState(!p),
    [name, set] = useState(p?.nome ?? ''),
    [cash, change] = useState(p?.precoCentavos ?? 0),
    [later, term] = useState(p?.precoPrazoCentavos ?? 0),
    [group, choose] = useState(''),
    [bottle, mark] = useState(p?.temVasilhame ?? false)
  return (
    <Card>
      {p && (
        <>
          <Row>
            <ProductArt name={p.nome} />
            <Line bold>
              {p.nome} • {money(p.precoCentavos)}
            </Line>
          </Row>
          <Button
            title={open ? 'Fechar' : 'Editar preços'}
            kind="light"
            onPress={() => show(!open)}
          />
        </>
      )}
      {open && (
        <>
          {p && pin.field}
          <Field label="Produto" value={name} onChangeText={set} />
          <Amount label="À vista" value={cash} onChange={change} />
          <Amount label="A prazo (zero usa à vista)" value={later} onChange={term} />
          {!p && (
            <Row>
              <Line>Tem vasilhame</Line>
              <Switch value={bottle} onValueChange={mark} />
            </Row>
          )}
          {!p && bottle && (
            <Choice
              values={['', 'base-1', 'base-3', 'base-0', 'base-12']}
              value={group}
              labels={{
                '': 'Pilha própria',
                'base-1': '20L',
                'base-3': '10L',
                'base-0': 'P13',
                'base-12': 'P45',
              }}
              onChange={choose}
            />
          )}
          <Button
            title={p ? 'Salvar preços' : 'Criar produto'}
            confirm={name + ' • ' + money(cash) + ' à vista e ' + money(later || cash) + ' a prazo'}
            onPress={async () => {
              if (p) await pin.verify()
              await price(name, cash, later, bottle, p?.id, bottle ? group : '')
              if (p) show(false)
              else {
                set('')
                change(0)
                term(0)
                mark(false)
              }
            }}
          />
          {p && (
            <Button
              title={p.ativo ? 'Desativar' : 'Ativar'}
              kind="light"
              confirm={'Alterar disponibilidade de ' + p.nome + '?'}
              onPress={() => toggle(p.id, !p.ativo)}
            />
          )}
        </>
      )}
    </Card>
  )
}

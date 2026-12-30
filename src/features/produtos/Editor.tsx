import { useState } from 'react'
import { ProductArt } from '@/components/Marca'
import { Switch } from 'react-native'
import { Button, Line, Row, Card, Field } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { price, toggle } from '@/services/produtoService'
import { money } from '@/lib/formatacao'
import type { Row as RecordRow } from '@/types'
export function ProductEditor({ p }: { p?: RecordRow<'produtos'> }) {
  const [open, show] = useState(!p),
    [name, set] = useState(p?.nome ?? ''),
    [cash, change] = useState(p?.precoCentavos ?? 0),
    [later, term] = useState(p?.precoPrazoCentavos ?? 0),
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
          <Field label="Produto" value={name} onChangeText={set} />
          <Amount label="À vista" value={cash} onChange={change} />
          <Amount label="A prazo (zero usa à vista)" value={later} onChange={term} />
          {!p && (
            <Row>
              <Line>Tem vasilhame</Line>
              <Switch value={bottle} onValueChange={mark} />
            </Row>
          )}
          <Button
            title={p ? 'Salvar preços' : 'Criar produto'}
            confirm={name + ' • ' + money(cash) + ' à vista e ' + money(later || cash) + ' a prazo'}
            onPress={async () => {
              await price(name, cash, later, bottle, p?.id)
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

import { Scan } from '@/features/estoque/Control'
import { Alert } from 'react-native'
import { pile, pileNames } from '@/lib/calculos'
import { useState } from 'react'
import { Page, Card, Button, Line } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { Difference } from '@/features/estoque/Count'
import { useRows } from '@/lib/firebase'
import { day } from '@/lib/formatacao'
import { closeStock } from '@/services/estoqueService'
import type { Counts } from '@/types'
export default function Closing() {
  const list = useRows('produtos'),
    past = useRows('fechamentos'),
    routes = useRows('rotas'),
    orders = useRows('entregas'),
    [full, set] = useState<Counts>({}),
    [empty, count] = useState<Counts>({})
  const pending = routes.rows.some(
    (r) => r.entregueEm && orders.rows.some((o) => o.id === r.id && !o.processada),
  )
  const products = list.rows.filter(
    (p) => p.controlaEstoque && !['base-4', 'base-5'].includes(p.id),
  )
  const complete =
    products.length > 0 &&
    products.every(
      (p) => p.id in full && (!p.temVasilhame || (p.grupo || pile(p.id)) !== p.id || p.id in empty),
    )
  const values = products.map((p) => {
    const expected = p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade
    return {
      produtoId: p.id,
      nome: p.nome,
      cheiosEsperados: expected,
      cheiosContados: full[p.id] ?? 0,
      vaziosEsperados: p.estoqueVazios,
      vaziosContados: empty[p.id] ?? 0,
      diferencaCheios: (full[p.id] ?? 0) - expected,
      diferencaVazios: (empty[p.id] ?? 0) - p.estoqueVazios,
    }
  })
  const saved = past.rows.find((r) => r.data === day())
  return (
    <Page title="Fechamento" sources={[list, past, routes, orders]}>
      {pending && <Line>Aguarde a conferência dos retornos.</Line>}
      {!products.length && <Line>Cadastre produtos para iniciar a contagem.</Line>}
      {saved ? (
        <Line bold>Fechamento de hoje registrado.</Line>
      ) : (
        <>
          <Scan
            onRead={(code) => {
              const p = products.find((x) => x.codigo === code)
              if (!p)
                return Alert.alert(
                  'Código desconhecido',
                  'Cadastre o código nos ajustes de estoque.',
                )
              set((prev) => ({ ...prev, [p.id]: (prev[p.id] || 0) + 1 }))
              Alert.alert(p.nome, 'Uma unidade adicionada à contagem.')
            }}
          />
          {values.map((v, i) => (
            <Card key={v.produtoId}>
              <Line bold>{v.nome}</Line>
              <Amount
                quantity
                label={
                  (products[i].temVasilhame ? 'Cheios' : 'Unidades') +
                  ' • esperado ' +
                  v.cheiosEsperados
                }
                value={full[v.produtoId]}
                onChange={(n) => set({ ...full, [v.produtoId]: n })}
              />
              {v.produtoId in full && <Difference label="Saldo" value={v.diferencaCheios} />}
              {products[i].temVasilhame &&
                (products[i].grupo || pile(v.produtoId)) === v.produtoId && (
                  <>
                    <Amount
                      quantity
                      label={
                        (pileNames[v.produtoId] || 'Vazios') +
                        ' • vazios esperados ' +
                        v.vaziosEsperados
                      }
                      value={empty[v.produtoId]}
                      onChange={(n) => count({ ...empty, [v.produtoId]: n })}
                    />
                    {v.produtoId in empty && (
                      <Difference label="Vazios" value={v.diferencaVazios} />
                    )}
                  </>
                )}
            </Card>
          ))}
          <Button
            disabled={!complete || pending}
            title="Fechar o dia"
            confirm="Salvar contagem definitiva de hoje sem ajustar o saldo?"
            onPress={() => closeStock(values)}
          />
        </>
      )}
      {[...past.rows].reverse().map((f) => (
        <Card key={f.id}>
          <Line bold>{f.data}</Line>
          {f.contagens.map((v) => (
            <Line key={v.produtoId}>
              {v.nome} • {v.cheiosContados}/{v.cheiosEsperados} unidades • {v.vaziosContados}/
              {v.vaziosEsperados} vazios
            </Line>
          ))}
        </Card>
      ))}
    </Page>
  )
}

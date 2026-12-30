import { Control } from '@/features/estoque/Control'
import { Loss } from '@/features/estoque/Loss'
import { pile, pileNames } from '@/lib/calculos'
import { day, money, dateLabel } from '@/lib/formatacao'
import { ProductArt } from '@/components/Marca'
import { router } from 'expo-router'
import { Page, Card, Line, Button, c, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import { useRows } from '@/lib/firebase'
export default function Stock() {
  const products = useRows('produtos'),
    entries = useRows('entradasEstoque')
  return (
    <Page title="Estoque" sources={[products, entries]}>
      <Button
        title="Entrada de mercadoria"
        onPress={() => router.push('/(admin)/entrada-estoque')}
      />
      <Button
        title="Conferir estoque"
        kind="light"
        onPress={() => router.push('/(admin)/fechamento')}
      />
      {!products.rows.length && <Empty text="Cadastre produtos no balcão." />}
      {entries.rows
        .filter((e) => e.validade && e.validade <= day(undefined, 30))
        .map((e) => (
          <Line key={e.id} bold color={c.error}>
            {e.nomeProduto} • conferir validade {e.validade}
          </Line>
        ))}
      {products.rows
        .filter((p) => !['base-4', 'base-5'].includes(p.id) && (p.grupo || pile(p.id)) === p.id)
        .map((p) => (
          <Card key={p.id}>
            <Row>
              <ProductArt name={pileNames[p.id] || p.nome} />
              <Line bold>
                {pileNames[p.id] || p.nome}
                {!p.ativo ? ' • inativo' : ''}
              </Line>
            </Row>
            <Line>
              {p.temVasilhame
                ? products.rows
                    .filter((b) => (b.grupo || pile(b.id)) === p.id)
                    .map((b) => b.nome + ' • ' + b.estoqueCheios + ' cheios')
                    .join('\n') +
                  '\n' +
                  p.estoqueVazios +
                  ' vazios • ' +
                  (p.avariados || 0) +
                  ' avariados'
                : p.estoqueQuantidade + ' unidades'}
            </Line>
            {products.rows
              .filter((b) => (b.grupo || pile(b.id)) === p.id)
              .map((b) => (
                <Control product={b} key={b.id} />
              ))}
            {p.temVasilhame && <Loss id={p.id} />}
            {(p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade) <= (p.minimo ?? 5) && (
              <Line bold color={c.error}>
                Estoque baixo
              </Line>
            )}
          </Card>
        ))}
      <Line bold size={24}>
        Compras
      </Line>
      {!entries.rows.length && <Empty />}
      {[...entries.rows]
        .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
        .map((e) => (
          <Card key={e.id}>
            <Line bold>
              {e.nomeProduto} • {dateLabel(e.criadoEm)}
            </Line>
            <Line>
              {e.fornecedor} • {e.cheiosEntraram || e.quantidadeEntrou} recebidos • {e.vaziosForam}{' '}
              vazios enviados
            </Line>
            <Line>
              {money(e.valorPagoCentavos)} • {money(e.custoUnitarioCentavos)} por unidade
            </Line>
            <Line>{e.observacao}</Line>
          </Card>
        ))}
    </Page>
  )
}

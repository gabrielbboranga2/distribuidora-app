import { ProductArt } from '@/components/Marca'
import { router } from 'expo-router'
import { Page, Card, Line, Button, c, Row } from '@/components/BotaoGrande'
import Empty from '@/components/EstadoVazio'
import { useRows } from '@/lib/firebase'
import { money, dateLabel } from '@/lib/formatacao'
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
      {products.rows.map((p) => (
        <Card key={p.id}>
          <Row>
            <ProductArt name={p.nome} />
            <Line bold>
              {p.nome}
              {!p.ativo ? ' • inativo' : ''}
            </Line>
          </Row>
          <Line>
            {p.temVasilhame
              ? p.estoqueCheios + ' cheios • ' + p.estoqueVazios + ' vazios'
              : p.estoqueQuantidade + ' unidades'}
          </Line>
          {(p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade) <= 5 && (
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

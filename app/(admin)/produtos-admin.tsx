import { Page, Button } from '@/components/BotaoGrande'
import { useRows } from '@/lib/firebase'
import { seed } from '@/services/produtoService'
import { ProductEditor } from '@/features/produtos/Editor'
export default function Products() {
  const list = useRows('produtos')
  return (
    <Page title="Produtos" sources={[list]}>
      <Button
        title="Cadastrar produtos iniciais"
        confirm="Cadastrar somente os itens iniciais que faltam?"
        onPress={seed}
      />
      <ProductEditor />
      {list.rows.map((p) => (
        <ProductEditor key={p.id + p.precoCentavos + '-' + p.precoPrazoCentavos} p={p} />
      ))}
    </Page>
  )
}

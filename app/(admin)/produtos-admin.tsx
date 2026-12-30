import { useState } from 'react'
import { Page, Button } from '@/components/BotaoGrande'
import { useRows } from '@/lib/firebase'
import { seed } from '@/services/produtoService'
import { ProductEditor } from '@/features/produtos/Editor'
export default function Products() {
  const list = useRows('produtos'),
    [open, show] = useState(false)
  return (
    <Page title="Produtos" sources={[list]}>
      <Button title={open ? 'Fechar cadastro' : '+ Novo produto'} onPress={() => show(!open)} />
      {open && <ProductEditor />}
      {list.rows.length === 0 && (
        <Button
          title="Cadastrar produtos iniciais"
          confirm="Cadastrar somente os itens iniciais que faltam?"
          onPress={seed}
        />
      )}
      {[...list.rows]
        .sort((a, b) => a.ordemExibicao - b.ordemExibicao)
        .map((p) => (
          <ProductEditor key={p.id + p.precoCentavos + '-' + p.precoPrazoCentavos} p={p} />
        ))}
    </Page>
  )
}

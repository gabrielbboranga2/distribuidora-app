import { useState } from 'react'
import { Button, Line, Card, c } from '@/components/BotaoGrande'
import { useRows, ref, transact, read, stamp, ensure } from '@/lib/firebase'
import { day, money } from '@/lib/formatacao'
import { pile, completed, inventory, adjust, forecast } from '@/lib/calculos'
import type { Counts } from '@/types'
export function Forecast() {
  const orders = useRows('entregas'),
    products = useRows('produtos'),
    entries = useRows('entradasEstoque'),
    events = useRows('eventos'),
    [open, toggle] = useState(false)
  let sales: Counts = {}
  for (const o of orders.rows)
    if (completed(o) && day(o.entregueEm || o.criadoEm) >= day(undefined, -6))
      sales = adjust(sales, inventory(o.itens).full)
  const due = entries.rows
    .filter((e) => e.vencimento && !events.rows.some((r) => r.id === 'pago-' + e.id))
    .sort((a, b) => a.vencimento!.localeCompare(b.vencimento!))
  return (
    <Card>
      <Button
        title={open ? 'Fechar compras' : 'Sugestões de compra e boletos'}
        kind="light"
        onPress={() => toggle(!open)}
      />
      {products.rows
        .filter((p) => p.ativo && p.controlaEstoque && !['base-4', 'base-5'].includes(p.id))
        .map((p) => {
          const stock = p.temVasilhame ? p.estoqueCheios : p.estoqueQuantidade
          const { days, order } = forecast(stock, sales[p.id] || 0, p.minimo ?? 5)
          const shared = (p.grupo || pile(p.id)) === p.id && p.temVasilhame
          const low = shared && p.estoqueVazios <= (p.minimoVazio ?? 0)
          if (!open && !low && days > 2 && stock > (p.minimo ?? 5)) return null
          return (
            <Line
              key={p.id}
              color={stock <= (p.minimo ?? 5) || days <= 2 || low ? c.error : c.text}
            >
              {p.nome} •{' '}
              {stock === 0
                ? 'esgotado'
                : days === Infinity
                  ? stock + ' disponíveis'
                  : 'acaba em ' + days + (days === 1 ? ' dia' : ' dias')}
              {open ? ' • pedir ' + order : ''}
              {shared ? ' • ' + p.estoqueVazios + ' vazios' : ''}
              {low ? ' • poucos vazios' : ''}
            </Line>
          )
        })}
      {due
        .filter((e) => open || e.vencimento! <= day(undefined, 3))
        .map((e) => (
          <Card key={e.id}>
            <Line bold>
              {e.fornecedor} • vence {e.vencimento} • {money(e.valorPagoCentavos)}
            </Line>
            <Button
              title="Marcar boleto pago"
              confirm="Confirmar pagamento já efetuado fora do aplicativo?"
              onPress={() =>
                transact(async (tx) => {
                  const entry = await read(tx, 'entradasEstoque', e.id),
                    r = ref('eventos', 'pago-' + e.id)
                  ensure(!(await tx.get(r)).exists(), 'Já confirmado.')
                  tx.set(r, {
                    ...stamp(),
                    tipo: 'BOLETO',
                    descricao: entry.fornecedor,
                    valor: entry.valorPagoCentavos,
                  })
                })
              }
            />
          </Card>
        ))}
    </Card>
  )
}

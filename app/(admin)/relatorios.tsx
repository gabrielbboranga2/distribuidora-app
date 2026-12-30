import { useState } from 'react'
import { Page, Line, Button, Choice, Card, Field } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { Photo } from '@/components/Photo'
import { whatsapp } from '@/components/IrAoDestino'
import { useRows } from '@/lib/firebase'
import { day, money, local, dateLabel } from '@/lib/formatacao'
import { completed, sumMap } from '@/lib/calculos'
import type { Counts } from '@/types'
const tabs = ['Período', 'Cobrança', 'Sem pedidos', 'Auditoria'] as const
function ranking(data: Counts, monetary = false) {
  return (
    Object.entries(data)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k, n]) => k + ' • ' + (monetary ? money(n) : n))
      .join('\n') || 'Sem movimento'
  )
}
export default function Reports() {
  const orders = useRows('entregas'),
    clients = useRows('clientes'),
    credits = useRows('movimentacoesFiado'),
    events = useRows('eventos'),
    entries = useRows('entradasEstoque'),
    products = useRows('produtos')
  const [tab, set] = useState<(typeof tabs)[number]>('Período'),
    [start, from] = useState(day(undefined, -29)),
    [end, to] = useState(day()),
    [days, change] = useState(10),
    [sort, order] = useState('Valor')
  const active = clients.rows.filter((r) => r.ativo !== false),
    sales = orders.rows.filter(completed),
    counts: Counts = {},
    buyers: Counts = {},
    hours: Counts = {},
    dates: Counts = {}
  const inRange = (d: string) => d >= start && d <= end
  for (const o of sales) {
    const time = o.entregueEm || o.criadoEm,
      k = day(time)
    if (!inRange(k)) continue
    const h = local(time).getHours() + 'h'
    hours[h] = (hours[h] || 0) + 1
    if (o.canal !== 'BALCAO') dates[k] = (dates[k] || 0) + 1
    if (o.clienteId) buyers[o.clienteNome] = (buyers[o.clienteNome] || 0) + o.totalCentavos
    for (const i of o.itens) counts[i.nome] = (counts[i.nome] || 0) + i.quantidade
  }
  const audit = [
    ...events.rows.map((e) => ({
      ...e,
      text:
        e.tipo +
        ' • ' +
        e.descricao +
        (e.valor != null ? ' • ' + money(e.valor) : '') +
        (e.tipo === 'AJUSTE' ? ' • ' + JSON.stringify(e.dados) : ''),
    })),
    ...credits.rows.map((m) => ({
      ...m,
      foto: '',
      text: m.tipo + ' • ' + m.descricao + ' • ' + money(m.valorCentavos),
    })),
    ...entries.rows.map((e) => ({
      ...e,
      foto: '',
      text:
        e.nomeProduto +
        ' • entrada ' +
        (e.cheiosEntraram || e.quantidadeEntrou) +
        ' • ' +
        money(e.valorPagoCentavos),
    })),
  ]
    .filter((e) => inRange(day(e.criadoEm)))
    .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
  const debtors = active
    .filter((r) => r.totalDevendoCentavos > 0)
    .map((r) => {
      let due = r.totalDevendoCentavos,
        since = 0
      for (const m of credits.rows
        .filter((m) => [r.id, ...(r.historico || [])].includes(m.clienteId) && m.tipo === 'DEBITO')
        .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)) {
        since = m.criadoEm?.toMillis()
        due -= m.valorCentavos
        if (due <= 0) break
      }
      return { ...r, age: since ? Math.floor((Date.now() - since) / 86400000) : 0 }
    })
    .sort((a, b) =>
      sort === 'Valor' ? b.totalDevendoCentavos - a.totalDevendoCentavos : b.age - a.age,
    )
  const missing = active.filter((r) => {
    const dates = sales
      .filter((o) => o.clienteId === r.id)
      .map((o) => (o.entregueEm || o.criadoEm)?.toMillis())
      .sort((a, b) => b - a)
    return (
      dates.length >= 2 &&
      dates[0] - dates[1] <= 9 * 86400000 &&
      Date.now() - dates[0] >= days * 86400000
    )
  })
  return (
    <Page title="Relatórios" sources={[orders, clients, events, credits, entries, products]}>
      <Choice
        values={tabs}
        labels={{
          Período: 'Período',
          Cobrança: 'Cobrança',
          'Sem pedidos': 'Sem pedidos',
          Auditoria: 'Auditoria',
        }}
        value={tab}
        onChange={set}
      />
      {(tab === 'Período' || tab === 'Auditoria') && (
        <>
          <Field label="De • AAAA-MM-DD" value={start} onChangeText={from} />
          <Field label="Até • AAAA-MM-DD" value={end} onChangeText={to} />
          {start > end && <Line>Confira o intervalo de datas.</Line>}
        </>
      )}
      {tab === 'Período' && (
        <>
          <Card>
            <Line bold>Mais vendidos</Line>
            <Line>{ranking(counts)}</Line>
            <Line bold>Clientes por valor</Line>
            <Line>{ranking(buyers, true)}</Line>
            <Line bold>Horários de pico</Line>
            <Line>{ranking(hours)}</Line>
            <Line bold>Entregas por dia</Line>
            {Object.entries(dates)
              .sort()
              .map(([k, n]) => (
                <Line key={k}>
                  {k} • {n}
                </Line>
              ))}
          </Card>
          <Card>
            <Line bold>
              Em aberto hoje • fiado{' '}
              {money(debtors.reduce((s, r) => s + r.totalDevendoCentavos, 0))}
            </Line>
            <Line bold>Vales</Line>
            {active
              .filter((r) => sumMap(r.vales || {}))
              .map((r) => (
                <Line key={r.id}>
                  {r.nome} •{' '}
                  {Object.entries(r.vales || {})
                    .map(([k, n]) =>
                      k === 'credito'
                        ? money(n)
                        : n + ' × ' + products.rows.find((p) => p.id === k)?.nome,
                    )
                    .join(', ')}
                </Line>
              ))}
          </Card>
        </>
      )}
      {tab === 'Cobrança' && (
        <>
          <Choice
            values={['Valor', 'Tempo']}
            value={sort}
            labels={{ Valor: 'Maior dívida', Tempo: 'Mais antiga' }}
            onChange={order}
          />
          {!debtors.length && <Line>Nenhuma dívida aberta.</Line>}
          {debtors.map((r) => (
            <Card key={r.id}>
              <Line bold>
                {r.nome} • {money(r.totalDevendoCentavos)} • {r.age} dias
              </Line>
              <Button
                title="Cobrar no WhatsApp"
                onPress={() =>
                  whatsapp(
                    r.telefone,
                    'Olá, ' +
                      r.nome +
                      '! Aqui é da Bornelli. Consta um saldo de ' +
                      money(r.totalDevendoCentavos) +
                      '. Podemos combinar o pagamento? Se já pagou, por favor nos avise. Obrigado!',
                  )
                }
              />
            </Card>
          ))}
        </>
      )}
      {tab === 'Sem pedidos' && (
        <>
          <Amount label="Dias desde a última compra" quantity value={days} onChange={change} />
          {!missing.length && <Line>Nenhum cliente semanal em atraso.</Line>}
          {missing.map((r) => (
            <Button
              key={r.id}
              title={r.nome + ' • WhatsApp'}
              onPress={() =>
                whatsapp(
                  r.telefone,
                  'Olá, ' + r.nome + '! Aqui é da Bornelli. Precisa de água ou gás nesta semana?',
                )
              }
            />
          ))}
        </>
      )}
      {tab === 'Auditoria' && (
        <>
          {!audit.length && <Line>Sem registros no período.</Line>}
          {audit.map((e) => (
            <Card key={e.id}>
              <Line bold>{e.text}</Line>
              <Line>
                {dateLabel(e.criadoEm)} • {e.criadoPor}
              </Line>
              {!!e.foto && <Photo value={e.foto} />}
            </Card>
          ))}
        </>
      )}
    </Page>
  )
}

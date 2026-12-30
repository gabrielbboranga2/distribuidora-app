import { useState } from 'react'
import { Card, Button, Field, Line, Choice, c } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { Photo } from '@/components/Photo'
import { whatsapp } from '@/components/IrAoDestino'
import { ensure, transact, ref, stamp } from '@/lib/firebase'
import { day, money } from '@/lib/formatacao'
import { counted, cash, completed, parts } from '@/lib/calculos'
import { shareSheet } from '@/lib/export'
import type { Counts, Row } from '@/types'
const modes = ['ABERTURA', 'SANGRIA', 'SUPRIMENTO', 'DESPESA', 'FECHAMENTO'] as const
const titles = {
  ABERTURA: 'Abertura',
  SANGRIA: 'Sangria',
  SUPRIMENTO: 'Suprimento',
  DESPESA: 'Despesa',
  FECHAMENTO: 'Fechamento',
}
export function Drawer({
  date,
  orders,
  events,
  payments,
}: {
  date: string
  orders: Row<'entregas'>[]
  events: Row<'eventos'>[]
  payments: Row<'movimentacoesFiado'>[]
}) {
  const [selectedMode, choose] = useState<(typeof modes)[number]>('ABERTURA'),
    [value, set] = useState(0),
    [reason, write] = useState(''),
    [photo, pick] = useState(''),
    [notes, count] = useState<Counts>({}),
    [open, show] = useState(false)
  const list = events.filter((e) => (e.data || day(e.criadoEm)) === date),
    moves = list.filter((e) => e.tipo in titles)
  const opening = moves.find((e) => e.tipo === 'ABERTURA'),
    closed = moves.find((e) => e.tipo === 'FECHAMENTO')
  const sales = orders.filter((o) => completed(o) && day(o.entregueEm || o.criadoEm) === date)
  const summary = cash(sales, payments),
    received = {
      DINHEIRO: 0,
      PIX: summary.sales.PIX,
      CARTAO: summary.sales.CARTAO - sales.reduce((s, o) => s + (o.taxa || 0), 0),
    }
  for (const o of orders)
    if (completed(o)) {
      const time = o.canal === 'BALCAO' ? o.entregueEm : o.dinheiroRecebidoEm
      if (time && day(time) === date) received.DINHEIRO += parts(o).DINHEIRO || 0
    }
  for (const e of list) if (e.tipo === 'BASE') received.DINHEIRO += e.dados?.dinheiro || 0
  for (const m of payments)
    if (m.formaPagamento && m.formaPagamento !== 'MARCOU')
      received[m.formaPagamento] += m.valorCentavos
  for (const e of list)
    if (e.tipo === 'VALE' && e.forma && e.forma !== 'MARCOU') received[e.forma] += e.valor || 0
  const amount = (key: string) =>
    moves.filter((e) => e.tipo === key).reduce((s, e) => s + (e.valor || 0), 0)
  const expected =
      received.DINHEIRO +
      amount('ABERTURA') +
      amount('SUPRIMENTO') -
      amount('SANGRIA') -
      amount('DESPESA'),
    actual = counted(notes)
  const rows: [string, number][] = [
    ['Vendido', summary.sold],
    ['Dinheiro recebido', received.DINHEIRO],
    ['Pix recebido', received.PIX],
    ['Cartão líquido', received.CARTAO],
    ['Marcou', summary.sales.MARCOU],
    ['Vale utilizado', sales.reduce((s, o) => s + (parts(o).VALE || 0), 0)],
    ['Com entregador', summary.pending],
    ['Abertura', amount('ABERTURA')],
    ['Despesas', amount('DESPESA')],
    ['Sangria', amount('SANGRIA')],
    ['Suprimento', amount('SUPRIMENTO')],
    ['Gaveta esperada', expected],
    [
      'Recebido menos despesas',
      received.DINHEIRO + received.PIX + received.CARTAO - amount('DESPESA'),
    ],
  ]
  const mode = opening ? (selectedMode === 'ABERTURA' ? 'DESPESA' : selectedMode) : 'ABERTURA'
  const close = mode === 'FECHAMENTO'
  return (
    <Card>
      <Line size={23} bold>
        Gaveta • {money(expected)}
      </Line>
      {closed && (
        <Line>
          Contado {money(closed.valor || 0)} • diferença{' '}
          {money((closed.valor || 0) - (closed.esperado || 0))}
        </Line>
      )}
      <Button
        title={open ? 'Recolher' : 'Movimentos e resumo'}
        kind="light"
        onPress={() => show(!open)}
      />
      {open && (
        <>
          {rows.map(([k, n]) => (
            <Line key={k}>
              {k} • {money(n)}
            </Line>
          ))}
          <Button
            title="Resumo no WhatsApp"
            onPress={() =>
              whatsapp('', [date, ...rows.map(([k, n]) => k + ' ' + money(n))].join('\n'))
            }
          />
          <Button
            title="Exportar planilha"
            kind="light"
            onPress={() =>
              shareSheet('Caixa-' + date, [
                ['Data', 'Descrição', 'Centavos'],
                ...rows.map(([k, n]) => [date, k, n]),
                ...moves.map((e) => [date, e.tipo + ' ' + e.descricao, e.valor]),
              ])
            }
          />
          {moves.map((e) => (
            <Line key={e.id}>
              {e.tipo} • {money(e.valor || 0)} • {e.descricao}
            </Line>
          ))}
          {date === day() && !closed && (
            <>
              <Choice
                values={opening ? modes.slice(1) : (['ABERTURA'] as const)}
                value={mode}
                onChange={choose}
                labels={titles}
              />
              {close ? (
                <>
                  {[20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1].map((k) => (
                    <Amount
                      key={k}
                      label={money(k)}
                      quantity
                      value={notes[k]}
                      onChange={(n) => count({ ...notes, [k]: n })}
                    />
                  ))}
                  <Line bold color={actual === expected ? c.success : c.error}>
                    Contado {money(actual)} • diferença {money(actual - expected)}
                  </Line>
                </>
              ) : (
                <Amount
                  label={mode === 'ABERTURA' ? 'Fundo inicial' : 'Valor em dinheiro'}
                  value={value}
                  onChange={set}
                />
              )}
              {!close && mode !== 'ABERTURA' && (
                <Field label="Motivo ou categoria" value={reason} onChangeText={write} />
              )}
              {mode === 'DESPESA' && <Photo value={photo} onChange={pick} />}
              <Button
                title={'Registrar ' + titles[mode]}
                confirm={titles[mode] + ' • ' + money(close ? actual : value) + '?'}
                onPress={async () => {
                  ensure(date === day(), 'Atualize a data.')
                  ensure(
                    close || mode === 'ABERTURA' || (reason.trim() && value > 0),
                    'Informe o motivo e o valor.',
                  )
                  await transact(async (tx) => {
                    const start = ref('eventos', 'abertura-' + date),
                      end = ref('eventos', 'fechamento-' + date)
                    ensure(!(await tx.get(end)).exists(), 'Caixa já fechado.')
                    ensure(
                      (await tx.get(start)).exists() === (mode !== 'ABERTURA'),
                      'Confira a abertura do caixa.',
                    )
                    tx.set(close ? end : mode === 'ABERTURA' ? start : ref('eventos'), {
                      ...stamp(),
                      data: date,
                      tipo: mode,
                      descricao: reason || titles[mode],
                      valor: close ? actual : value,
                      esperado: expected,
                      dados: close ? notes : {},
                      foto: mode === 'DESPESA' ? photo : '',
                    })
                  })
                  set(0)
                  write('')
                  pick('')
                  choose('DESPESA')
                }}
              />
            </>
          )}
        </>
      )}
    </Card>
  )
}

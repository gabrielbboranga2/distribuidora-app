import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { Page, Line, Button, Field, Choice } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { useRows } from '@/lib/firebase'
import { supply, opening } from '@/services/estoqueService'
import { usePin } from '@/features/auth/Pin'
import { unit, pile } from '@/lib/calculos'
import { labels, money } from '@/lib/formatacao'
import { methods, type Method } from '@/types'
export default function Entry() {
  const { produto } = useLocalSearchParams<{ produto?: string }>()
  const pin = usePin(),
    [valid, expire] = useState(''),
    [due, date] = useState('')
  const list = useRows('produtos'),
    [initial, mode] = useState(false),
    [id, select] = useState(produto ?? ''),
    [n, set] = useState(0),
    [out, send] = useState(0),
    [cost, pay] = useState(0),
    [method, choose] = useState<Method>('PIX'),
    [supplier, name] = useState(''),
    [note, write] = useState('')
  const rows = list.rows.filter(
      (x) => x.ativo && x.controlaEstoque && !['base-4', 'base-5'].includes(x.id),
    ),
    p = rows.find((x) => x.id === id)
  return (
    <Page title="Entrada de estoque" sources={[list]}>
      {!rows.length && <Line>Cadastre um produto ativo.</Line>}
      {p ? (
        <>
          <Button
            title={p.nome + ' • trocar'}
            kind="light"
            onPress={() => {
              select('')
              send(0)
              mode(false)
              set(0)
            }}
          />
          {!p.saldoInicial && !p.estoqueCheios && !p.estoqueVazios && !p.estoqueQuantidade && (
            <Button
              kind="light"
              title={initial ? 'Voltar para compra' : 'Registrar saldo inicial sem compra'}
              onPress={() => {
                mode(!initial)
                send(0)
              }}
            />
          )}
          <Amount
            label={p.temVasilhame ? 'Cheios recebidos' : 'Quantidade recebida'}
            value={n}
            quantity
            onChange={set}
          />
          {p.temVasilhame && (
            <Amount
              label={
                initial
                  ? 'Vazios já em estoque'
                  : 'Vazios enviados • disponíveis ' +
                    list.rows.find((x) => x.id === (p.grupo || pile(id)))?.estoqueVazios
              }
              value={out}
              quantity
              onChange={send}
            />
          )}
          {initial && pin.field}
          {initial ? (
            <Button
              title="Salvar saldo inicial"
              confirm={'Registrar ' + n + ' unidades e ' + out + ' vazios sem gerar compra?'}
              onPress={async () => {
                await pin.verify()
                await opening(id, n, out)
                router.back()
              }}
            />
          ) : (
            <>
              <Amount label="Total pago" value={cost} onChange={pay} />
              <Line bold>Por unidade {money(n ? unit(cost, n) : 0)}</Line>
              <Choice values={methods} onChange={choose} value={method} labels={labels} />
              <Field label="Fornecedor" value={supplier} onChangeText={name} />
              <Field
                label="Vencimento do boleto • AAAA-MM-DD (opcional)"
                value={due}
                onChangeText={date}
              />
              {p.temVasilhame && (
                <Field
                  label="Validade do lote • AAAA-MM-DD (opcional)"
                  value={valid}
                  onChangeText={expire}
                />
              )}
              <Field label="Observação" value={note} onChangeText={write} />
              <Button
                title="Registrar compra"
                confirm={
                  n + ' × ' + p.nome + ' por ' + money(cost) + ' • enviar ' + out + ' vazios?'
                }
                onPress={async () => {
                  await supply(
                    id,
                    n,
                    out,
                    cost,
                    method,
                    supplier,
                    note,
                    p.temVasilhame ? valid : '',
                    due,
                  )
                  router.back()
                }}
              />
            </>
          )}
        </>
      ) : (
        rows.map((x) => (
          <Button kind="light" key={x.id} title={x.nome} onPress={() => select(x.id)} />
        ))
      )}
    </Page>
  )
}

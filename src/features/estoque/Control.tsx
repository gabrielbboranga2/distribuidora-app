import { useState, useRef } from 'react'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { Alert } from 'react-native'
import { Button, Field, Line, Card } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { usePin } from '@/features/auth/Pin'
import { ensure, read, transact, stamp, ref, useRows } from '@/lib/firebase'
import { pile } from '@/lib/calculos'
import { money, dateLabel } from '@/lib/formatacao'
import type { Row } from '@/types'
export function Scan({ onRead }: { onRead: (code: string) => void }) {
  const [permission, request] = useCameraPermissions(),
    [active, set] = useState(false),
    lock = useRef(false)
  return (
    <>
      <Button
        title={active ? 'Parar leitor' : 'Ler código de barras'}
        kind="light"
        onPress={async () => {
          if (active) return set(false)
          ensure(
            permission?.granted || (await request()).granted,
            'Libere a câmera nos ajustes do Android.',
          )
          lock.current = false
          set(true)
        }}
      />
      {active && (
        <CameraView
          style={{ height: 220 }}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'itf14'],
          }}
          onBarcodeScanned={({ data }) => {
            if (lock.current) return
            lock.current = true
            set(false)
            onRead(data)
          }}
        />
      )}
    </>
  )
}
export function Control({ product: p }: { product: Row<'produtos'> }) {
  const [open, show] = useState(false)
  return open ? (
    <Form product={p} close={() => show(false)} />
  ) : (
    <Button kind="light" title={'Ajustes e custo • ' + p.nome} onPress={() => show(true)} />
  )
}
function Form({ product: p, close }: { product: Row<'produtos'>; close: () => void }) {
  const field = p.temVasilhame ? 'estoqueCheios' : 'estoqueQuantidade',
    shared = p.temVasilhame && p.id === (p.grupo || pile(p.id))
  const [units, set] = useState(p[field]),
    [empty, count] = useState(p.estoqueVazios),
    [minimum, change] = useState(p.minimo ?? 5),
    [minEmpty, setMin] = useState(p.minimoVazio ?? 0),
    [code, barcode] = useState(p.codigo || ''),
    [note, write] = useState(''),
    pin = usePin(),
    entries = useRows('entradasEstoque', 'produtoId', p.id),
    products = useRows('produtos')
  const adjusting = units !== p[field] || empty !== p.estoqueVazios
  return (
    <Card>
      <Line bold>{p.nome}</Line>
      <Amount quantity label="Estoque mínimo" value={minimum} onChange={change} />
      {shared && <Amount quantity label="Mínimo de vazios" value={minEmpty} onChange={setMin} />}
      {!p.temVasilhame && (
        <>
          <Field label="Código de barras" value={code} onChangeText={barcode} />
          <Scan onRead={barcode} />
        </>
      )}
      <Amount quantity label="Saldo físico de unidades" value={units} onChange={set} />
      {shared && <Amount quantity label="Vazios da pilha" value={empty} onChange={count} />}
      {adjusting && (
        <>
          <Field label="Motivo do ajuste" value={note} onChangeText={write} />
          {pin.field}
        </>
      )}
      <Button
        title="Salvar alterações"
        confirm={
          'Confirmar saldo de ' +
          units +
          ' unidades' +
          (shared ? ' e ' + empty + ' vazios' : '') +
          '?'
        }
        onPress={async () => {
          if (adjusting) {
            ensure(note.trim(), 'Informe o motivo.')
            await pin.verify()
          }
          ensure(
            !code || !products.rows.some((x) => x.id !== p.id && x.codigo === code),
            'Código já usado em outro produto.',
          )
          await transact(async (tx) => {
            const current = await read(tx, 'produtos', p.id)
            ensure(
              current[field] === p[field] && current.estoqueVazios === p.estoqueVazios,
              'O saldo mudou. Feche e abra os ajustes novamente.',
            )
            tx.update(ref('produtos', p.id), {
              [field]: units,
              estoqueVazios: empty,
              minimo: minimum,
              minimoVazio: minEmpty,
              codigo: code,
            })
            tx.set(ref('eventos'), {
              ...stamp(),
              tipo: adjusting ? 'AJUSTE' : 'CONFIGURAÇÃO',
              produtoId: p.id,
              descricao: p.nome + ' • ' + note,
              dados: {
                antes: p[field],
                depois: units,
                vaziosAntes: p.estoqueVazios,
                vaziosDepois: empty,
              },
            })
          })
          close()
          Alert.alert('Estoque atualizado')
        }}
      />
      <Button title="Voltar" kind="light" onPress={close} />
      <Line bold>Custo por unidade</Line>
      {!entries.rows.length && <Line>Sem compras registradas.</Line>}
      {entries.rows
        .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
        .map((e) => (
          <Line key={e.id}>
            {dateLabel(e.criadoEm)} • {e.fornecedor} • {money(e.custoUnitarioCentavos)}
          </Line>
        ))}
    </Card>
  )
}

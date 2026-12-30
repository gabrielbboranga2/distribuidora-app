import { useState } from 'react'
import { Alert, Linking } from 'react-native'
import { router } from 'expo-router'
import { addDoc, collection } from '@react-native-firebase/firestore'
import * as Location from 'expo-location'
import { Button, Card, Line, Field, c } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { useRows, db, email, stamp, ensure } from '@/lib/firebase'
import { dateLabel, money } from '@/lib/formatacao'
import {
  completed,
  distance,
  inventory,
  loadSummary,
  difference,
  pileNames,
  adjust,
} from '@/lib/calculos'
import { check, useRoutes } from '@/lib/offline'
import { confirmReturn, describe, policy } from '@/services/turnoService'
import type { Row as RecordRow, Counts, Shift } from '@/types'
const label = (k: string) =>
  k === 'dinheiro' ? 'Dinheiro' : k === 'cartoes' ? 'Comprovantes de cartão' : pileNames[k] || k
const format = (k: string, n: number) => label(k) + ' ' + (k === 'dinheiro' ? money(n) : n)
const summary = (data: Counts) => describe(data, format)
const destination = (r: RecordRow<'rotas'>) =>
  r.lat != null && r.lng != null ? r.lat + ',' + r.lng : r.clienteEndereco
function send(
  tipo: Shift['tipo'],
  ids: string[] = [],
  dados: Counts = {},
  extra: Partial<Shift> = {},
) {
  return addDoc(collection(db, 'turnos'), {
    ...stamp(),
    entregadorEmail: email(),
    tipo,
    ids,
    dados,
    ...extra,
  })
}
export function Load() {
  const list = useRoutes(),
    events = useRows('turnos', 'entregadorEmail', email()),
    config = useRows('politica')
  const [origin, locate] = useState<{ lat: number; lng: number }>(),
    [base, show] = useState(false),
    [counts, count] = useState<Counts>({}),
    [bike, edit] = useState(false),
    [moto, change] = useState<Counts>({})
  const sorted = [...events.rows].sort(
    (a, b) => (b.criadoEm?.toMillis() ?? Date.now()) - (a.criadoEm?.toMillis() ?? Date.now()),
  )
  const latest = sorted.find((s) => s.tipo === 'INICIO' || s.tipo === 'FIM'),
    active = latest?.tipo === 'INICIO',
    vehicle = sorted.find((s) => s.tipo === 'MOTO')
  const past = new Set(sorted.filter((s) => s.tipo === 'BASE').flatMap((s) => s.ids))
  const route = list.rows.filter((o) => o.status === 'A_CAMINHO'),
    pending = list.rows.filter((o) => o.status === 'PENDENTE')
  const delivered = list.rows.filter(
    (o) => completed(o) && !!o.entregueEm && !past.has(o.id) && o.versao === 2,
  )
  const shift = list.rows
    .filter(
      (o) =>
        completed(o) &&
        !!o.entregueEm &&
        o.entregueEm.toMillis() >= (latest?.criadoEm?.toMillis() ?? Date.now()),
    )
    .sort((a, b) => a.entregueEm!.toMillis() - b.entregueEm!.toMillis())
  const pinned = shift.filter((o) => o.lat != null && o.lng != null),
    km = pinned.reduce((s, r, i) => (i ? s + distance(pinned[i - 1], r) : 0), 0)
  const expected = loadSummary(delivered),
    settings = config.rows[0],
    commission = (settings?.comissao || 0) * shift.length
  const stock: Counts = {}
  for (const o of route)
    for (const i of o.itens) stock[i.nome] = (stock[i.nome] || 0) + i.quantidade
  const empties = route.reduce((s, o) => adjust(s, inventory(o.itens).returns), {} as Counts)
  const stops = route
    .filter(destination)
    .sort((a, b) => (origin ? distance(origin, a) - distance(origin, b) : 0))
  async function open(start: number) {
    const group = stops.slice(start, start + 9).map((r) => encodeURIComponent(destination(r)))
    const last = group.pop()
    await Linking.openURL(
      'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' +
        last +
        (group.length ? '&waypoints=' + group.join('%7C') : ''),
    )
  }
  if (list.loading || events.loading || config.loading)
    return <Line>Carregando carga e turno…</Line>
  if (list.error || events.error || config.error)
    return (
      <Button
        title="Falha ao consultar a rota. Tentar novamente"
        onPress={() => {
          list.retry()
          events.retry()
          config.retry()
        }}
      />
    )
  return (
    <>
      {(list.cached || events.cached) && <Line>Dados locais • sincronização pendente</Line>}
      <Card>
        <Line bold size={26}>
          {route.length} para entregar
        </Line>
        <Line>{summary(expected)}</Line>
        {!!settings?.limite && expected.dinheiro >= settings.limite && (
          <Line color={c.error} bold>
            Limite de dinheiro atingido. Volte à base.
          </Line>
        )}
        <Line bold>Levar</Line>
        <Line>
          {Object.entries(stock)
            .map(([k, n]) => n + ' × ' + k)
            .join(', ') || 'Carga vazia'}
        </Line>
        <Line>Trazer • {summary(empties) || 'sem vazios previstos'}</Line>
        {pending.length > 0 && (
          <Button
            title={'Pegar todas as pendentes • ' + pending.length}
            onPress={async () => {
              for (const o of pending) await check(o.id, undefined, '', o.revisao)
            }}
          />
        )}
        {!!route.length && (
          <Button
            title="Ordenar por proximidade"
            kind="light"
            onPress={async () => {
              ensure(
                (await Location.requestForegroundPermissionsAsync()).granted,
                'Ative a localização.',
              )
              const { coords } = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
              })
              locate({ lat: coords.latitude, lng: coords.longitude })
            }}
          />
        )}
        {stops
          .filter((_, i) => i % 9 === 0)
          .map((r, i) => (
            <Button
              key={r.id}
              title={
                stops.length <= 9
                  ? 'Abrir rota com todas as paradas'
                  : 'Abrir rota • trecho ' + (i + 1)
              }
              onPress={() => open(i * 9)}
            />
          ))}
        {stops.length !== route.length && <Line>Paradas sem endereço ficaram fora do Maps.</Line>}
        {[...stops, ...route.filter((r) => !destination(r))].map((r) => (
          <Button
            key={r.id}
            title={r.clienteNome + ' • ' + (r.numero || r.clienteEndereco || 'sem endereço')}
            kind="light"
            onPress={() => router.push('/(entregador)/entrega/' + r.id)}
          />
        ))}
        <Button title="Cheguei na base" kind="accent" onPress={() => show(!base)} />
        {base && (
          <>
            {Object.keys(expected).map((k) => (
              <Amount
                key={k}
                label={label(k)}
                quantity={k !== 'dinheiro'}
                value={counts[k]}
                onChange={(n) => count({ ...counts, [k]: n })}
              />
            ))}
            <Line>Diferença • {summary(difference(expected, counts))}</Line>
            <Button
              title="Enviar conferência"
              disabled={
                !delivered.length || Object.keys(expected).some((k) => counts[k] === undefined)
              }
              confirm="Conferiu dinheiro, comprovantes e vazios?"
              onPress={async () => {
                await send(
                  'BASE',
                  delivered.map((o) => o.id),
                  counts,
                )
                count({})
                show(false)
              }}
            />
            {!delivered.length && <Line>Sem entregas a conferir.</Line>}
          </>
        )}
      </Card>
      <Card>
        {active && (
          <Line>
            {shift.length} entregas • {km.toFixed(1)} km entre pinos • {money(commission)} de
            comissão
          </Line>
        )}
        <Button
          title={active ? 'Encerrar turno' : 'Iniciar turno'}
          onPress={async () => {
            if (active)
              await send(
                'FIM',
                shift.map((o) => o.id),
                {},
                { distancia: Math.round(km * 1000), comissao: commission },
              )
            else await send('INICIO')
          }}
        />
        {vehicle && (
          <Line bold>
            Odômetro {vehicle.km} km • óleo em {vehicle.oleo} • revisão em {vehicle.manutencao}
          </Line>
        )}
        {vehicle &&
          (vehicle.km || 0) + 100 >=
            Math.min(vehicle.oleo || Infinity, vehicle.manutencao || Infinity) && (
            <Line color={c.error} bold>
              Confira o prazo de óleo e manutenção.
            </Line>
          )}
        <Button title="Moto e abastecimento" kind="light" onPress={() => edit(!bike)} />
        {bike && (
          <>
            {Object.entries({
              km: 'Quilometragem atual',
              litros: 'Litros abastecidos',
              oleo: 'Próxima troca de óleo em km',
              manutencao: 'Próxima revisão em km',
            }).map(([key, v]) => (
              <Amount
                key={key}
                label={v}
                quantity
                value={moto[key]}
                onChange={(n) => change({ ...moto, [key]: n })}
              />
            ))}
            <Button
              title="Salvar registro da moto"
              onPress={async () => {
                ensure(
                  moto.km >= (vehicle?.km || 0) && moto.oleo && moto.manutencao,
                  'Confira a quilometragem, o óleo e a revisão.',
                )
                await send('MOTO', [], {}, moto)
                edit(false)
                change({})
              }}
            />
          </>
        )}
        {sorted.slice(0, 8).map((s) => (
          <Line key={s.id}>
            {dateLabel(s.criadoEm)} •{' '}
            {s.tipo === 'FIM'
              ? s.ids.length +
                ' entregas • ' +
                money(s.comissao || 0) +
                ' • ' +
                (s.distancia || 0) / 1000 +
                ' km'
              : s.tipo === 'BASE'
                ? s.conferido
                  ? 'Conferido • ' + summary(s.diferenca || {})
                  : 'Aguardando conferência'
                : s.tipo === 'MOTO'
                  ? s.km + ' km • ' + (s.litros || 0) + ' L'
                  : 'Turno iniciado'}
          </Line>
        ))}
      </Card>
    </>
  )
}
export function Base() {
  const shifts = useRows('turnos'),
    orders = useRows('entregas'),
    config = useRows('politica'),
    [limit, set] = useState<number>(),
    [fee, amount] = useState<number>(),
    [note, write] = useState('')
  const current = config.rows[0]
  if (shifts.loading || orders.loading || config.loading) return <Line>Conferindo turnos…</Line>
  if (shifts.error || orders.error || config.error)
    return (
      <Button
        title="Falha ao consultar os retornos. Tentar novamente"
        onPress={() => {
          shifts.retry()
          orders.retry()
          config.retry()
        }}
      />
    )
  return (
    <>
      <Card>
        <Amount
          label="Voltar à base com este valor • zero desativa"
          value={limit ?? current?.limite}
          onChange={set}
        />
        <Amount label="Comissão por entrega" value={fee ?? current?.comissao} onChange={amount} />
        <Button
          title="Salvar política de rota"
          confirm="Aplicar os valores aos turnos?"
          onPress={() => policy(limit ?? current?.limite ?? 0, fee ?? current?.comissao ?? 0)}
        />
      </Card>
      {!shifts.rows.length && <Line>Nenhum turno iniciado.</Line>}
      {shifts.rows
        .sort((a, b) => b.criadoEm?.seconds - a.criadoEm?.seconds)
        .map((s) => {
          const expected = loadSummary(orders.rows.filter((o) => s.ids.includes(o.id)))
          return (
            <Card key={s.id}>
              <Line bold>
                {s.entregadorEmail} • {dateLabel(s.criadoEm)}
              </Line>
              {s.tipo === 'BASE' ? (
                <>
                  <Line>Previsto • {summary(expected)}</Line>
                  <Line>Declarado • {summary(s.dados)}</Line>
                  <Line bold>
                    Diferença • {summary(s.diferenca || difference(expected, s.dados))}
                  </Line>
                  {s.conferido ? (
                    <Line>Conferido • {s.observacao}</Line>
                  ) : (
                    <>
                      <Field label="Observação" value={note} onChangeText={write} />
                      <Button
                        title="Conferir retorno e receber dinheiro"
                        confirm={
                          'Registrar conferência de ' +
                          money(s.dados.dinheiro || 0) +
                          ' e guardar diferenças?'
                        }
                        onPress={async () => {
                          const result = await confirmReturn(s.id, note)
                          write('')
                          Alert.alert('Conferido', summary(result))
                        }}
                      />
                    </>
                  )}
                </>
              ) : (
                <Line>
                  {s.tipo === 'FIM'
                    ? s.ids.length +
                      ' entregas • ' +
                      (s.distancia || 0) / 1000 +
                      ' km • ' +
                      money(s.comissao || 0)
                    : s.tipo === 'MOTO'
                      ? s.km + ' km • ' + s.litros + ' L'
                      : 'Início do turno'}
                </Line>
              )}
            </Card>
          )
        })}
    </>
  )
}

import { useState, useEffect } from 'react'
import { Alert } from 'react-native'
import { setDoc } from '@react-native-firebase/firestore'
import { Button, Line, Card, c } from '@/components/BotaoGrande'
import { useRows, ref, stamp } from '@/lib/firebase'
import { day, money, local } from '@/lib/formatacao'
import { dispatch } from '@/services/entregaService'
import { notify } from '@/lib/notificacoes'
import type { Row } from '@/types'
import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'
const date = (n: number) => new TZDate(n, 'America/Sao_Paulo')
function key(e: Row<'eventos'>) {
  return 'agenda-' + e.id + (e.tipo === 'SEMANAL' ? day() : '')
}
const busy = new Set<string>(),
  errors = new Set<string>()
async function send(e: Row<'eventos'>) {
  if (!e.pedido || busy.has(e.id)) return
  busy.add(e.id)
  try {
    await dispatch({ ...e.pedido, schedule: e.id }, key(e))
    try {
      await notify(e.pedido.driver)
    } catch {
      Alert.alert('Na fila, sem alerta. Reenvie pela entrega.')
    }
  } finally {
    busy.delete(e.id)
  }
}
function useProgram() {
  const events = useRows('eventos'),
    orders = useRows('entregas')
  const [now, tick] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 15000)
    return () => clearInterval(t)
  }, [])
  const list = events.rows.filter(
    (e) =>
      ['AGENDA', 'SEMANAL', 'OFERTA'].includes(e.tipo) &&
      !events.rows.some((x) => x.id === 'fim-' + e.id) &&
      !orders.rows.some((o) => o.id === key(e)),
  )
  return {
    list,
    now,
    ready:
      !events.loading &&
      !orders.loading &&
      !events.cached &&
      !orders.cached &&
      !events.error &&
      !orders.error,
  }
}
export function useAgenda() {
  const { list, now, ready } = useProgram()
  useEffect(() => {
    if (!ready) return
    for (const e of list)
      if (e.tipo === 'AGENDA' && (e.quando || Infinity) <= now && !errors.has(e.id))
        void send(e).catch(() => {
          errors.add(e.id)
          Alert.alert('Agendamento pendente', 'Confira estoque, pagamento e cliente em Agenda.')
        })
  }, [list, now, ready])
}
export function Agenda() {
  const { list, now } = useProgram(),
    [open, set] = useState(false)
  return (
    <>
      {!!list.length && (
        <Button
          kind="light"
          title={'Agenda e ofertas • ' + list.length}
          onPress={() => set(!open)}
        />
      )}
      {list.map((e) => {
        const due =
          e.tipo === 'SEMANAL'
            ? (e.data || '') <= day() && date(e.quando!).getDay() === local().getDay()
            : e.tipo === 'AGENDA' && (e.quando || Infinity) <= now
        if (!open && !due) return null
        return (
          <Card key={e.id}>
            <Line bold color={due ? c.error : c.primary}>
              {e.tipo} • {e.quando ? format(date(e.quando), 'dd/MM/yyyy HH:mm') : ''}
            </Line>
            <Line>
              {e.descricao} • {money(e.valor || 0)}
            </Line>
            {due && (
              <Button
                title={e.tipo === 'SEMANAL' ? 'Confirmar pedido de hoje' : 'Enviar agora'}
                onPress={() => send(e)}
              />
            )}
            <Button
              title="Desativar"
              kind="light"
              confirm={'Encerrar ' + e.descricao + '?'}
              onPress={() =>
                setDoc(ref('eventos', 'fim-' + e.id), {
                  ...stamp(),
                  tipo: 'FIM',
                  descricao: e.descricao,
                })
              }
            />
          </Card>
        )
      })}
    </>
  )
}

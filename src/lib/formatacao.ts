import { format, addDays } from 'date-fns'
import { TZDate } from '@date-fns/tz'
import type { Timestamp } from '@react-native-firebase/firestore'
export const money = (value: number) =>
  (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const normalize = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export const local = (time?: Timestamp) =>
  new TZDate(time?.toMillis() ?? Date.now(), 'America/Sao_Paulo')
export const day = (time?: Timestamp, offset = 0) =>
  format(addDays(local(time), offset), 'yyyy-MM-dd')
export const dateLabel = (time?: Timestamp) =>
  time ? format(local(time), 'dd/MM/yyyy HH:mm') : 'Sincronizando'
export const labels = {
  DINHEIRO: 'Dinheiro',
  PIX: 'Pix',
  CARTAO: 'Cartão',
  VALE: 'Vale',
  OCORRENCIA: 'Ocorrência',
  MARCOU: 'Marcou',
  PENDENTE: 'Pendente',
  A_CAMINHO: 'A caminho',
  ENTREGUE_AGUARDANDO_DINHEIRO: 'Aguardando dinheiro',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
  ENTREGADOR: 'Entregador',
  ADMINISTRACAO: 'Administração',
}

import {
  balance,
  loadSummary,
  difference,
  distance,
  forecast,
  counted,
  unit,
  change,
  cash,
  itemsFor,
  total,
  buildItems,
  inventory,
  adjust,
  vouchers,
} from './calculos'
import type { Order, Credit, Row } from '@/types'
const water = {
  id: 'vita',
  nome: 'Água 20L Vita',
  precoCentavos: 1500,
  temVasilhame: true,
} as Row<'produtos'>
const gas = { ...water, id: 'gas', precoCentavos: 13000, precoPrazoCentavos: 13600 }
test('Odirley recebe uma Vita e R$ 5 de troco', () => {
  const value = total(itemsFor([water], { vita: 1 }))
  expect(value).toBe(1500)
  expect(change(value, 2000)).toBe(500)
})
test('dinheiro insuficiente', () => expect(() => change(1500, 1400)).toThrow())
test('valor exato', () => expect(change(1500, 0)).toBe(0))
test('cheios e vazios', () => {
  expect(balance(10, 8, 3)).toBe(15)
  expect(balance(10, 3, 8)).toBe(5)
})
test('estoque negativo', () => expect(() => balance(2, 0, 3)).toThrow())
test('centavos fracionários rejeitados', () => expect(() => balance(0, 1.5, 0)).toThrow())
test('arredonda o custo unitário', () => expect(unit(1001, 3)).toBe(334))
test('não divide por zero', () => expect(() => unit(100, 0)).toThrow())
test('preço a prazo e convênio', () => {
  expect(total(itemsFor([gas], { gas: 2 }, {}, 'MARCOU'))).toBe(27200)
  expect(total(itemsFor([gas], { gas: 2 }, { gas: 12300 }, 'MARCOU'))).toBe(24600)
})
test('caixa separa pagamentos e estornos', () => {
  const order = {
    formaPagamento: 'DINHEIRO',
    status: 'ENTREGUE_AGUARDANDO_DINHEIRO',
    totalCentavos: 1500,
  } as Order
  const payment = { tipo: 'PAGAMENTO', valorCentavos: 500 } as Credit
  expect(
    cash(
      [
        order,
        { ...order, status: 'CANCELADA' },
        { ...order, status: 'FINALIZADA', formaPagamento: 'MARCOU' },
      ],
      [payment, { ...payment, estorno: true }],
    ),
  ).toEqual({
    sales: { DINHEIRO: 1500, PIX: 0, CARTAO: 0, MARCOU: 1500 },
    sold: 3000,
    pending: 1500,
    received: 500,
  })
})

const catalog = [
  { ...water, id: 'base-1', ativo: true },
  { ...water, id: 'base-2', ativo: true, precoCentavos: 1400 },
  { ...water, id: 'base-4', ativo: true, precoCentavos: 3800, temVasilhame: false },
]
test('Águas de marcas distintas usam uma pilha e preços individuais', () => {
  const items = buildItems(catalog, { 'base-1': 1, 'base-2': 1 }, { 'base-1': 1600 })
  expect(total(items)).toBe(3000)
  expect(inventory(items)).toEqual({
    full: { 'base-1': 1, 'base-2': 1 },
    empty: {},
    returns: { 'base-1': 2 },
  })
})
test('Completo consome cheio e vazio sem exigir devolução', () =>
  expect(inventory(buildItems(catalog, { 'base-4:base-2': 1 }))).toEqual({
    full: { 'base-2': 1 },
    empty: { 'base-1': 1 },
    returns: {},
  }))
test('Vale com Pix só lança a diferença após confirmação', () => {
  const items = buildItems(catalog, { 'base-1': 1, 'base-2': 1 }),
    wallet = { 'base-1': 10 }
  expect(adjust(wallet, vouchers(items, 1500, wallet), -1)).toEqual({ 'base-1': 9 })
  const o = {
    totalCentavos: 2900,
    pagamentos: { VALE: 1500, PIX: 1400 },
    status: 'PENDENTE',
  } as Order
  expect(cash([o], []).sold).toBe(0)
  expect(cash([{ ...o, status: 'FINALIZADA' }], []).sold).toBe(1400)
})

test('Previsão considera uma semana mais o mínimo', () => {
  expect(forecast(3, 21, 2)).toEqual({ days: 1, order: 20 })
  expect(forecast(3, 0, 5).order).toBe(2)
})
test('Contagem da gaveta em centavos', () =>
  expect(counted({ 5000: 2, 100: 5, 25: 3 })).toBe(10575))

test('Conferência separa dinheiro, cartão e vazios e mostra diferenças', () => {
  const o = {
    status: 'ENTREGUE_AGUARDANDO_DINHEIRO',
    pagamentos: { DINHEIRO: 1500, CARTAO: 1400 },
    retornos: { 'base-1': 2 },
  } as unknown as Order
  const expected = loadSummary([o, { ...o, status: 'PENDENTE' }])
  expect(difference(expected, { dinheiro: 1400, 'base-1': 1, cartoes: 1 })).toEqual({
    dinheiro: -100,
    'base-1': -1,
    cartoes: 0,
  })
})
test('Distância ignora endereços sem pino', () => {
  expect(distance({}, { lat: 0, lng: 0 })).toBe(Infinity)
  expect(distance({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.195, 2)
})

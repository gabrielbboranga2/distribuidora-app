import { balance, unit, change, cash, itemsFor, total } from './calculos'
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

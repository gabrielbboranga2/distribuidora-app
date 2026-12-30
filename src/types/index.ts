import type { Timestamp } from '@react-native-firebase/firestore'
export type Role = 'ADMINISTRACAO' | 'ENTREGADOR'
export const methods = ['DINHEIRO', 'PIX', 'CARTAO', 'MARCOU'] as const
export type Method = (typeof methods)[number]
export type Counts = Record<string, number>
type Audit = { criadoPor: string; criadoEm: Timestamp }
export type Permit = Audit & {
  email: string
  nome: string
  ativo: boolean
  perfil: Role
  atualizadoEm: Timestamp
}
export type User = Pick<Permit, 'email' | 'nome' | 'ativo' | 'perfil'> &
  Audit & { uid: string; pushToken: string; ultimoLoginEm: Timestamp }
export type Product = Audit & {
  nome: string
  precoCentavos: number
  precoPrazoCentavos?: number
  temVasilhame: boolean
  controlaEstoque: boolean
  estoqueCheios: number
  estoqueVazios: number
  estoqueQuantidade: number
  ativo: boolean
  ordemExibicao: number
  saldoInicial?: { unidades: number; vazios: number } & Audit
}
export type Client = Audit & {
  nome: string
  nomeBusca: string
  endereco: string
  telefone: string
  observacao: string
  precosEspeciais: Counts
  avisoEspecial: string
  totalDevendoCentavos: number
  vasilhamesDevendo: Counts
  ultimoPedidoEm: Timestamp | null
  quantidadePedidos: number
}
export type Item = {
  produtoId: string
  nome: string
  quantidade: number
  precoUnitarioCentavos: number
  subtotalCentavos: number
  temVasilhame: boolean
}
export type RouteOrder = Audit & {
  clienteId: string
  clienteNome: string
  clienteEndereco: string
  itens: Item[]
  totalCentavos: number
  formaPagamento: Method
  trocoParaCentavos: number
  trocoCentavos: number
  status: 'PENDENTE' | 'A_CAMINHO' | 'ENTREGUE_AGUARDANDO_DINHEIRO' | 'FINALIZADA' | 'CANCELADA'
  entregadorEmail: string
  entregueEm: Timestamp | null
  pegouVazio: boolean
  quantidadeVaziosPegos: number
  retornos: Counts
  limites: Counts
}
export type Order = RouteOrder & {
  dinheiroRecebidoEm: Timestamp | null
  dinheiroRecebidoPor: string | null
  motivoCancelamento?: string
  processada: boolean
}
export type Entry = Audit & {
  produtoId: string
  nomeProduto: string
  cheiosEntraram: number
  vaziosForam: number
  quantidadeEntrou: number
  valorPagoCentavos: number
  custoUnitarioCentavos: number
  formaPagamentoCompra: Method
  fornecedor: string
  observacao: string
}
export type Credit = Audit & {
  clienteId: string
  tipo: 'DEBITO' | 'PAGAMENTO'
  valorCentavos: number
  formaPagamento?: Method
  entregaId?: string
  descricao: string
  estorno?: boolean
}
export type Count = {
  produtoId: string
  nome: string
  cheiosEsperados: number
  cheiosContados: number
  vaziosEsperados: number
  vaziosContados: number
  diferencaCheios: number
  diferencaVazios: number
}
export type Closing = Audit & { data: string; contagens: Count[] }
export type Tables = {
  emailsPermitidos: Permit
  usuarios: User
  produtos: Product
  clientes: Client
  entregas: Order
  rotas: RouteOrder
  entradasEstoque: Entry
  movimentacoesFiado: Credit
  fechamentos: Closing
}
export type Row<K extends keyof Tables> = Tables[K] & { id: string }

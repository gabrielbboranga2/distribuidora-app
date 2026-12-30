import type { Timestamp } from '@react-native-firebase/firestore'
export type Role = 'ADMINISTRACAO' | 'ENTREGADOR'
export const methods = ['DINHEIRO', 'PIX', 'CARTAO', 'MARCOU'] as const
export type Method = (typeof methods)[number]
export type Counts = Record<string, number>
type Audit = { criadoPor: string; criadoEm: Timestamp }
export type Permit = Audit & {
  telefone?: string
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
  grupo?: string
  avariados?: number
  minimo?: number
  minimoVazio?: number
  codigo?: string
  saldoInicial?: { unidades: number; vazios: number } & Audit
}
export type Client = Audit &
  Address & {
    apelido?: string
    favorito?: boolean
    ativo?: boolean
    unido?: string
    historico?: string[]
    limite?: number
    vales?: Counts
    reservas?: Counts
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
  estoqueId?: string
  pilha?: string
  completo?: boolean
  opcao?: string
  produtoId: string
  nome: string
  quantidade: number
  precoUnitarioCentavos: number
  subtotalCentavos: number
  temVasilhame: boolean
}
export type RouteOrder = Audit &
  Address & {
    versao?: number
    comando?: string
    telefone?: string
    pagamentos?: Parts
    urgente?: boolean
    ocorrencia?: string
    acaoEm?: Timestamp
    anterior?: RouteOrder['status']
    revisao?: number
    cartao?: string
    canal?: 'BALCAO' | 'ENTREGA'
    pix?: string
    clienteId: string
    clienteNome: string
    clienteEndereco: string
    itens: Item[]
    totalCentavos: number
    formaPagamento: Method
    trocoParaCentavos: number
    trocoCentavos: number
    status:
      | 'PENDENTE'
      | 'A_CAMINHO'
      | 'ENTREGUE_AGUARDANDO_DINHEIRO'
      | 'FINALIZADA'
      | 'CANCELADA'
      | 'OCORRENCIA'
    entregadorEmail: string
    entregueEm: Timestamp | null
    pegouVazio: boolean
    quantidadeVaziosPegos: number
    retornos: Counts
    limites: Counts
  }
export type Order = RouteOrder & {
  base?: string
  usos?: Counts
  taxa?: number
  desconto?: number
  oferta?: string
  motivo?: string
  dinheiroRecebidoEm: Timestamp | null
  dinheiroRecebidoPor: string | null
  motivoCancelamento?: string
  processada: boolean
}
export type Entry = Audit & {
  validade?: string
  vencimento?: string
  boleto?: boolean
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
export type Address = {
  rua?: string
  numero?: string
  bairro?: string
  referencia?: string
  lat?: number | null
  lng?: number | null
}
export type Parts = Partial<Record<Method | 'VALE', number>>
export type EventRow = Audit & {
  pedido?: import('@/services/entregaService').Sale
  quando?: number
  esperado?: number
  tipo: string
  descricao: string
  valor?: number
  quantidade?: number
  produtoId?: string
  clienteId?: string
  entregaId?: string
  forma?: Method
  foto?: string
  dados?: Counts
  data?: string
  inativo?: boolean
}
export type Shift = Audit & {
  entregadorEmail: string
  tipo: 'INICIO' | 'FIM' | 'BASE' | 'MOTO'
  ids: string[]
  dados: Counts
  km?: number
  litros?: number
  oleo?: number
  manutencao?: number
  distancia?: number
  comissao?: number
  conferido?: boolean
  diferenca?: Counts
  observacao?: string
}
export type Tables = {
  turnos: Shift
  politica: Audit & { limite: number; comissao: number }
  eventos: EventRow
  ajustes: Audit & {
    chave: string
    nome: string
    cidade: string
    limite?: number
    comissao?: number
  }
  contatos: Audit & {
    email: string
    telefone: string
    nome: string
    perfil: Role
    pushToken?: string
    ativo: boolean
  }
  mensagens: Audit & { texto: string; entregadorEmail: string; entregaId: string; lida: boolean }
  ocorrencias: Audit & { entregadorEmail: string; entregaId: string; texto: string; foto?: string }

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

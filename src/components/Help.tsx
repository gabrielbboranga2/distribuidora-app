import { Page, Line, Card } from './BotaoGrande'
import type { ReactNode } from 'react'
const admin = [
  [
    'Nova entrega',
    'Escolha volume e marca. Para galão completo, selecione a opção Completo. O pedido reserva produtos até a entrega ou cancelamento.',
  ],
  [
    'Venda no balcão',
    'Pode continuar sem cliente. Se o cliente vai marcar ou usar vale, selecione o cadastro. Confira o pagamento antes de concluir.',
  ],
  [
    'Pagamento',
    'Digite em centavos. Digite 1500 para R$ 15,00. Dividir permite combinar meios. Confira Pix no banco. Programar usa a agenda enquanto a administração estiver aberta e conectada.',
  ],
  [
    'Entregas',
    'Veja o que separar. Abra o pedido para trocar o entregador, editar itens, marcar urgente ou cancelar. Para dinheiro, confirme só o que recebeu.',
  ],
  [
    'Retornos e turnos',
    'Confira os valores e os vazios declarados na chegada. As diferenças ficam registradas. Configure aqui a comissão e o limite de dinheiro.',
  ],
  [
    'Clientes e fiado',
    'Busque o cliente, receba uma conta ou registre um vale. Corrija lançamentos informando um motivo. Unir cadastros transfere saldos e vincula o histórico.',
  ],
  [
    'Produtos e estoque',
    'Cadastre preços, informe as compras e registre avarias. A pilha de vazios é comum às marcas do mesmo tamanho. Em Fechamento, conte o saldo físico.',
  ],
  [
    'Caixa do dia',
    'Abra a gaveta com o fundo inicial. Registre saídas e entradas extras. Confira o dinheiro e exporte a planilha depois de sincronizar.',
  ],
  [
    'Usuários',
    'Cadastre telefone e e-mail, perfil e situação. Configure Pix e o PIN deste aparelho. Teste os alertas com o entregador.',
  ],
]
const street = [
  [
    'Carga, rota e turno',
    'Inicie o turno, confira os itens e use Pegar todas para sair com vários pedidos. Ordene as paradas e abra o Maps. Confira se há pedidos sem endereço.',
  ],
  [
    'Abrir entrega',
    'Toque em Peguei na saída. Confira valor e troco. A entrega presume todos os vazios. Se nenhum voltou, toque em Não peguei o vazio antes de confirmar.',
  ],
  [
    'Entreguei',
    'Confirme só depois de entregar. Em caso de engano, abra Histórico e desfaça em até cinco minutos, antes da conferência.',
  ],
  [
    'Informar problema',
    'Selecione a ocorrência e, se precisar, anexe uma foto. Avise a administração na conversa da entrega.',
  ],
  [
    'Cheguei na base',
    'Declare quanto trouxe de dinheiro, comprovantes e vazios. Aguarde a conferência. Encerre o turno e atualize os quilômetros em Moto e abastecimento.',
  ],
  [
    'Alto contraste',
    'Aumenta o tamanho das letras e dos botões. Para voltar, toque em Modo normal.',
  ],
]
export function Help({ office = false, children }: { office?: boolean; children?: ReactNode }) {
  return (
    <Page title="Ajuda">
      {children}
      {[
        ...(office ? admin : street),
        [
          'Conversa',
          'Use as mensagens rápidas, ligação ou WhatsApp. Confira o telefone cadastrado.',
        ],
        [
          'Sem sinal',
          'Aguarde o aviso de pendências desaparecer ao reconectar. Não repita pedidos. Não limpe o aplicativo com pendências.',
        ],
        ['Sair', 'Encerra a sessão e exige a senha no próximo acesso.'],
      ].map(([k, v]) => (
        <Card key={k}>
          <Line bold>{k}</Line>
          <Line>{v}</Line>
        </Card>
      ))}
    </Page>
  )
}

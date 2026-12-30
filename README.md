# Bornelli • Água e Gás

## Android 1.1

Instale o APK novo sobre o anterior. O formato APK é exclusivo do Android. O ícone de olho alterna a exibição da senha em cada campo. Ao criar a conta, digite a mesma senha nas duas linhas.

A tela de produtos tem filtros por categoria, ilustrações locais e total fixo. Os desenhos representam o tipo de produto. Confira a marca e o volume no nome. Quando o saldo estiver zerado, toque em **Dar entrada** e informe o estoque físico existente ou a nova compra.

No Android do entregador, use a conta autorizada, confirme o e-mail e toque em **Ativar alertas**. Na Administração, abra **Usuários → Testar notificação**. O teste não movimenta o caixa, não cria pedidos nem altera o estoque. O Expo confirma a aceitação da solicitação. Confira o recebimento no aparelho.

Na fila ou no detalhe da entrega, **VAMOS** envia apenas o endereço ao Google Maps e solicita navegação. Sem o aplicativo, tenta abrir as direções pelo navegador. Inclua número, bairro, cidade e UF no cadastro e confira o destino sugerido antes de sair. Abrir o mapa não altera o status da entrega.

Aplicativo Android para registrar pedidos, controlar vasilhames, cobrar fiado e conferir o dinheiro do entregador. A **Administração** opera o balcão e os saldos. O **Entregador** consulta apenas a própria rota e confirma entregas.

O código precisa de um projeto Firebase configurado e de uma compilação nativa. **Expo Go não funciona.** O repositório público não inclui contas, clientes, banco, credenciais ou APK.

## 1. Preparar o computador

No Windows, instale Git e Node.js 24. Abra o PowerShell na pasta em que deseja guardar o projeto. Se já está na pasta do aplicativo, pule as duas primeiras linhas.

```powershell
git clone https://github.com/gabrielbboranga2/distribuidora-app.git
Set-Location distribuidora-app
npm install
npm install -g firebase-tools eas-cli
firebase login
eas login --browser
```

Autorize cada serviço no navegador. No Expo, a conta precisa de permissão de compilação e credenciais. O projeto original é [@gabribor/distribuidora-app](https://expo.dev/accounts/gabribor/projects/distribuidora-app). Para uma cópia independente, remova owner e extra.eas.projectId do app.json e rode `eas init` na sua conta antes de configurar as variáveis.

## 2. Preparar o Firebase

1. Abra o [console](https://console.firebase.google.com/). O projeto original é `distribuidora-app-7392`. Se ele aparecer, selecione-o sem criar outro. Para começar do zero, escolha Criar projeto, dê um nome e conclua. Nas instruções abaixo use o ID do seu projeto.
2. Em Criação → Authentication → Começar → Método de login, habilite E-mail/senha e salve. Não é necessário habilitar link sem senha.
3. Ative a [API do Firestore no projeto original](https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=distribuidora-app-7392) se a consulta retornar 403. Aguarde a propagação.
4. Em Firestore Database, crie a base padrão Standard em modo produção na região **southamerica-east1 (São Paulo)**. Confira a região antes de confirmar. Como alternativa ao passo 4 pelo painel, use a primeira linha de criação abaixo apenas se ainda não existir banco. Publique as regras antes de cadastrar clientes.

```powershell
$project = 'distribuidora-app-7392'
firebase firestore:databases:create "(default)" --location southamerica-east1 --project $project
firebase deploy --only firestore:rules --project $project
```

As consultas usam igualdade simples e ordenação local. Não há índices compostos obrigatórios. Para reverter uma mudança de regras, recupere o arquivo de uma versão revisada do Git e repita o deploy. Nunca abra o banco em modo teste para corrigir uma falha de acesso.

## 3. Configuração do aplicativo

Na engrenagem do Firebase, abra Configurações do projeto → Geral → Seus aplicativos. Registre Android com o pacote exato `br.com.gabrielbboranga.distribuidora`. Baixe **google-services.json** e deixe na raiz ao lado de app.json. O Firebase nativo usa esse arquivo para autenticação, persistência e notificações.

Registre também um app Web, sem Hosting. Em Configuração do SDK → Configuração, localize os valores públicos. Na raiz, se ainda não existir .env, execute:

```powershell
Copy-Item .env.example .env
notepad .env
```

| Variável | Campo da configuração web |
|---|---|
| EXPO_PUBLIC_FIREBASE_API_KEY | apiKey |
| EXPO_PUBLIC_FIREBASE_PROJECT_ID | projectId |
| EXPO_PUBLIC_FIREBASE_APP_ID | appId |
| EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID | messagingSenderId |
| EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET | storageBucket |
| EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN | authDomain |

Salve após o sinal de igual, uma variável por linha. Valores EXPO_PUBLIC ficam visíveis no aplicativo. A proteção efetiva depende do Firebase Auth e das Firestore Security Rules. O app confere o ID se fornecido. Os outros valores Web documentam a configuração e não substituem o arquivo nativo. O appId Web é diferente do Android.

Como o Git ignora o arquivo Android, envie-o como variável do tipo arquivo ao projeto EAS correto antes de compilar:

```powershell
eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview --environment production --non-interactive
```

O app.config.ts resolve o caminho no servidor. Localmente ele usa o arquivo na raiz. Em caso de variável já cadastrada, confira a qual projeto pertence antes de atualizá-la.

## 4. Primeiro acesso

No Firestore, guia Dados → Iniciar coleção, digite **emailsPermitidos**. O ID do documento é o e-mail real do primeiro administrador, inteiro e em minúsculas. Não use ID automático. Cadastre os sete campos abaixo pelo console uma única vez.

| Campo | Tipo | Valor |
|---|---|---|
| email | string | mesmo e-mail do ID |
| nome | string | nome da pessoa |
| perfil | string | ADMINISTRACAO |
| ativo | boolean | true |
| criadoPor | string | console |
| criadoEm | timestamp | data e hora atuais |
| atualizadoEm | timestamp | data e hora atuais |

No celular, escolha Criar conta, informe esse e-mail e sua própria senha, abra o link recebido e toque em Já verifiquei meu e-mail. Verifique a pasta de spam. Se a conta já existir, use Esqueci a senha. Sem verificação, documento e liberação ativa, não há acesso interno. O login de cada perfil é confirmado por dois segundos.

Em Usuários informe nome e e-mail, escolha Entregador e toque em Liberar acesso. O entregador cria e verifica a própria conta. Desative ou edite o perfil pela mesma tela. A lista de permissões é a fonte de autoridade. O documento usuarios é uma cópia atualizada no acesso. Com conexão, a mudança de perfil ou bloqueio afeta a sessão aberta.

## 5. Notificações Android

1. Confira em Configurações do projeto → Cloud Messaging se a API Firebase Cloud Messaging v1 está habilitada.
2. No Google Cloud, use uma conta de serviço dedicada com a função Firebase Cloud Messaging API Admin. Guarde a chave JSON privada fora deste repositório e fora de pastas compartilhadas.
3. Execute `eas credentials -p android`, escolha preview e o gerenciamento da conta de serviço Google para notificações FCM v1. Envie o arquivo privado diretamente ao EAS. Siga o [guia oficial de credenciais FCM](https://docs.expo.dev/push-notifications/fcm-credentials/). Esse arquivo é diferente do google-services.json.
4. Instale o APK em um Android físico, faça login como entregador e permita notificações. Em Configurações do Android → Aplicativos → Distribuidora → Notificações, confira som e vibração do canal Entregas. Use Ativar alertas para repetir o registro.
5. A Administração envia um aviso genérico pelo Expo Push Service, que encaminha ao FCM. Se falhar após a gravação, abra a entrega e use Reenviar alerta. Não repita a venda. O aceite do serviço não garante som no aparelho. O token corresponde ao último dispositivo registrado por usuário. Não habilite a exigência de um token privado do Expo Push no cliente móvel.

## 6. Gerar e instalar

Para trabalhar no computador, primeiro faça uma compilação de desenvolvimento e instale no celular. A primeira compilação pode solicitar a criação de uma chave Android. Guarde a chave no EAS e preserve a mesma assinatura nas atualizações.

```powershell
eas build --platform android --profile development
npx expo start
```

Abra o Development Build e leia o QR code na mesma rede. Para o APK independente do computador, use:

```powershell
eas build --platform android --profile preview
```

Aguarde o estado Finished. Abra o link do build no celular e toque em Install ou Download. Se solicitado, permita temporariamente instalar desta fonte, confirme e retire essa permissão depois. Para gerar o AAB da Play Store, execute `eas build --platform android --profile production`. O AAB não é o APK.

## 7. Operação no balcão

- **Produtos** → Cadastrar produtos iniciais cria 16 itens com IDs fixos. Repetir preserva preços e saldos. Edite preços ou desative um produto. Preço a prazo zero usa o valor à vista.
- **Estoque** → Entrada de mercadoria → escolha o produto. Para migrar o caderno, use Registrar saldo inicial sem compra. Nas compras seguintes, lance o recebido, vazios enviados, valor total, forma, fornecedor e observação. O custo por unidade é arredondado para o centavo mais próximo. Alerta baixo em cinco unidades ou menos.
- **Clientes** → Novo cliente ou Editar cliente e preços. Um valor especial positivo tem prioridade inclusive no fiado. Zero remove a condição. Para convênio com preço à vista, registre o preço atual como especial e revise se mudar a tabela. Use o campo de aviso para exigir pedido de compra. Exemplos de valores de contrato para gás são R$ 123,00 e R$ 140,00. Para água, R$ 16,00. Nenhum cliente real vem no código.
- **Nova entrega** → Produtos → Enviar para entregador → Cliente → Pagamento. Confirme endereço, aviso, entregador e valor. Os campos monetários recebem dígitos em centavos. Para R$ 20,00 digite 2000. Uma Vita de R$ 15,00 deve mostrar R$ 5,00 de troco. Repetir o último pedido aplica preços atuais. A falta de saldo bloqueia o envio.
- **Minha rota** → Abrir entrega → A caminho → Entreguei. Ajuste os vazios por produto. Zero significa que todos ficaram devendo. Segure por dois segundos. Pix, cartão e fiado terminam nessa etapa. Dinheiro aguarda Recebi o dinheiro do entregador na administração. O Histórico do entregador mantém a confirmação original.
- **Entregas** → Conferência permite cancelar pedidos em aberto com motivo. O estoque volta e o fiado recebe lançamento contrário. Confira pagamentos parciais antes de cancelar. Nenhuma entrega é apagada.
- **Cliente** → Conta permite receber parcialmente e fazer correção com motivo. Correções ajustam o saldo sem movimentar dinheiro. Um recebimento real lançado errado continua visível no caixa original e exige conferência administrativa.
- **Caixa** usa a data de criação da venda em São Paulo, inclui pedidos abertos, exclui cancelados e separa o recebimento de contas pela data do pagamento. A pendência reflete a situação atual das vendas daquela data. Balcão agrega todas as datas.
- **Fechamento** registra uma contagem diária sem sobrescrever o estoque. O esperado é o saldo transacional acumulado até a conferência. Cheios partem da abertura, somam compras e retiram vendas líquidas de cancelamentos. Vazios somam retornos e retiram os enviados. Aguarde a sincronização, encerre os pedidos e confira as diferenças antes de salvar. Não há bloqueio de vendas posteriores.

## 8. Segurança e limites

As regras operam em documentos inteiros. Por isso, entregas é administrativa e rotas contém a parte operacional sem o segundo check. O entregador só pode alterar a confirmação de sua rota. O painel administrativo conectado processa retornos e atualiza a entrega em transação idempotente. Com o painel fechado a confirmação permanece na rota até ele reabrir. Não existe servidor próprio. Até dez tipos de vasilhames por pedido são validados individualmente nas regras.

O Firestore nativo guarda leituras no aparelho. Após autenticação online, os registros já consultados continuam disponíveis em quedas de rede. Abrir do zero exige login e autorização online. As [transações do Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions) exigem conexão. Não há fila de vendas offline. Use bloqueio de tela, aparelhos confiáveis e limpe dados do aplicativo antes de transferir um aparelho a outra pessoa.

**Nunca publique** senhas, códigos de login, tokens, dados reais de clientes, .env, google-services.json, chaves de serviço, arquivos de assinatura, credenciais de push, cópias do banco ou logs de depuração. Use somente .env.example vazio no Git. A pasta .local é temporária, ignorada e usada apenas para emulador e exportações de verificação.

## 9. Qualidade e próximos passos

```powershell
npm run check
npm run lint
npm test
npx expo-doctor
npx expo export --platform android --output-dir .local/export
npm audit --omit=dev
```

- [x] Fluxos por perfil, cadastro, comanda, recebimentos, controle de estoque e conferência.
- [x] Dez testes Jest somente para cálculos. Verificação separada no emulador de regras com perfis sintéticos, incluindo tentativa de alteração de preço, leitura indevida, exclusão e retorno acima do pedido.
- [x] TypeScript estrito, lint, Expo Doctor e exportação do bundle Android.
- [ ] Antes do uso real, validar regras publicadas, login e troca de perfil em dois celulares, push com tela bloqueada, venda concorrente, cache, cancelamento e fechamento. O bundle local não é um APK.
- [ ] Revisar as dependências transitivas. Na revisão inicial restaram 8 alertas altos e 5 moderados do npm audit. Evite atualizações forçadas sem refazer os testes.

Detalhes de uso incluem saldo inicial separado de compras, reenvio de alerta sem duplicar venda e confirmação de preços dentro da transação. Evoluções prioritárias são homologar os fluxos em dois aparelhos, paginar o histórico conforme o volume crescer e adicionar conciliação de devoluções antigas de vasilhames.

### Interface

Barlow local 500/700/900. Título 32/41, subtítulo 24/31, ação 18/23 em negrito, corpo 18/23 e legenda 16/21. Espaçamento entre letras de −0,45 nos títulos e zero no corpo. O arquivo src/constants/cores.ts reúne as cores e escalas. Botões de 56 px em azul para ações, laranja para seleção e branco para ações secundárias. Campos têm rótulo e foco, cartões agrupam comandas, selos destacam preços e avisos. Cabeçalho com retorno nativo, ações no fim do fluxo. Margens de 16 px no celular e 32 px a partir de 600 px, com largura máxima de 800 px.

### Versões diretas

Node 24.22.3, npm 11.19.1, Firebase CLI 16.0.1 e EAS CLI 28.5.0. O package-lock.json fixa as dependências.

```text
@date-fns/tz@1.5.0
@expo-google-fonts/barlow@0.4.1
@hookform/resolvers@7.1.1
@react-native-firebase/app@26.4.0
@react-native-firebase/auth@26.4.0
@react-native-firebase/firestore@26.4.0
@types/jest@29.5.14
@types/react@19.2.18
date-fns@4.4.0
eslint-config-expo@55.0.1
eslint@9.39.5
expo-constants@55.0.17
expo-dev-client@55.0.41
expo-font@55.0.8
expo-linking@55.0.17
expo-notifications@55.0.27
expo-router@55.0.18
expo-splash-screen@55.0.25
expo-status-bar@55.0.6
expo-system-ui@55.0.22
expo@55.0.32
jest@29.7.0
jiti@2.7.0
lucide-react-native@1.97.0
prettier@3.10.3
react-hook-form@7.94.0
react-native-safe-area-context@5.6.2
react-native-screens@4.23.0
react-native-svg@15.15.3
react-native@0.83.10
react@19.2.0
ts-jest@29.4.16
typescript@5.9.3
zod@4.6.7
zustand@5.1.1
```

### Arquivos versionados

```text
.env.example
.gitignore
.npmrc
.prettierrc
README.md
app.config.ts
app.json
app/
  (admin)/
    _layout.tsx
    caixa.tsx
    cliente/
      [id].tsx
    clientes.tsx
    entrada-estoque.tsx
    entrega/
      [id].tsx
    entregas.tsx
    estoque.tsx
    fechamento.tsx
    inicio.tsx
    nova-entrega/
      cliente.tsx
      pagamento.tsx
      produtos.tsx
    produtos-admin.tsx
    usuarios.tsx
  (auth)/
    aguardando-liberacao.tsx
    criar-conta.tsx
    login.tsx
  (entregador)/
    _layout.tsx
    entrega/
      [id].tsx
    historico.tsx
    inicio.tsx
  _layout.tsx
  index.tsx
eas.json
eslint.config.mts
firebase.json
firestore.indexes.json
firestore.rules
package-lock.json
package.json
src/
  components/
    BadgeStatus.tsx
    BotaoGrande.tsx
    IrAoDestino.tsx
    Marca.tsx
    BuscaCliente.tsx
    CampoDinheiro.tsx
    CardEntrega.tsx
    EstadoVazio.tsx
    ModalConfirmacaoSegurar.tsx
    SeletorQuantidade.tsx
  constants/
    adaptive.png
    agua10.png
    agua20.png
    agua5.png
    carvao.png
    copos.png
    icone.png
    marca.png
    p13.png
    p45.png
    pacote.png
    cores.ts
    produtosIniciais.ts
  features/
    auth/
      Form.tsx
    caixa/
      Day.tsx
    clientes/
      Editor.tsx
    entregas/
      Queue.tsx
      cart.ts
    estoque/
      Count.tsx
    fiado/
      Payment.tsx
    produtos/
      Editor.tsx
    usuarios/
      Users.tsx
  lib/
    calculos.test.ts
    calculos.ts
    firebase.ts
    formatacao.ts
    notificacoes.ts
  services/
    authService.ts
    clienteService.ts
    entregaService.ts
    estoqueService.ts
    fiadoService.ts
    produtoService.ts
    usuarioService.ts
  stores/
    sessaoStore.ts
  types/
    index.ts
tsconfig.json
```

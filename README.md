# Bornelli • Água e Gás

## Android 2.2 • instalação recomendada

Instale somente o APK mais recente nos dois Androids, sobre a versão anterior, com o mesmo pacote e assinatura. Na primeira abertura use internet. APK não instala no iPhone.

### Rota e retorno

1. Em Carga, rota e turno, inicie o turno. Se a fila for toda sua, use Pegar todas. Confira os itens e os vazios a trazer.
2. Ordenar por proximidade usa a distância em linha reta dos pinos até o celular. Confira a sequência no Maps. Cada trecho abre até nove destinos. Paradas sem destino continuam na lista.
3. Confirme as entregas. O check de saída e o de entrega ficam no AsyncStorage até a transação ser aceita. Abra Histórico para desfazer em até cinco minutos antes da conferência. Para devolução parcial, use Não peguei o vazio e digite quantos trouxeram. Utilize Informar problema para fotos e ocorrências.
4. Ao voltar, use Cheguei na base. Informe dinheiro, quantidade de comprovantes e vazios por tamanho, mesmo quando zero. A administração confere em Retornos e turnos. O botão registra as diferenças, confirma o dinheiro dos pedidos pendentes e preserva o histórico. Evite confirmar o mesmo dinheiro em separado. Turnos e conferências exigem conexão para confirmação pelo servidor.
5. Encerre o turno, atualize a moto e confira os prazos de óleo e revisão. A distância é a soma em linha reta entre os destinos com pino, sem rastrear a pessoa. A comissão é estimada com base no valor configurado ao encerrar.

### Continuidade e limites

- Uma sessão nativa verificada nas últimas 24 horas pode reabrir usando o perfil correspondente em cache se o servidor demorar mais de cinco segundos. Desativação e troca de função são detectadas quando a conexão volta. Nunca empreste o aparelho desbloqueado. A senha não é salva pelo aplicativo.
- O balcão pode continuar vendendo o catálogo já carregado. Cada operação local recebe um identificador único. A fila tenta reenviar a cada oito segundos enquanto o app está aberto no perfil original. Ao voltar a conexão, aguarde o aviso de pendências sumir antes de fechar o caixa. O horário oficial dos lançamentos é o do servidor na sincronização. Se houver divergência de saldo, preço ou permissão, a operação permanece pendente. Confira com a administração antes de repetir. Não desinstale, limpe os dados ou troque de aparelho com pendências.
- Ao abrir a administração com internet, o aplicativo cria uma cópia diária no armazenamento privado local. A leitura é feita por coleção e não é um retrato transacional simultâneo. O backup não inclui senhas, chaves Pix ou tokens. Desinstalar apaga esses arquivos. Em Ajuda e cópias de segurança, exporte uma planilha CSV para local protegido. As colunas identificam coleção, documento, parte e dados JSON. Reúna as partes em ordem para documentos grandes. O app não restaura automaticamente e as fotos podem ocupar espaço. Cópias e listas fazem leituras do Firestore. Monitore a cota gratuita.
- Não há serviço em segundo plano garantido. Uma falha de push não cancela o pedido. Verifique a fila. Faça um teste nos dois celulares antes de usar no expediente. Sem pagamento real, confira permissões, endereço no Maps, toque do chat com tela bloqueada, leitura de um código, câmera e compartilhamento. Para testes de venda utilize um projeto separado.

## Android 2.1

- Em Pagamento, use Orçamento para enviar os valores sem reservar estoque. Programar permite agendar um pedido ou sugerir a mesma compra semanalmente. Informe a data e o horário de São Paulo. O app administrativo verifica a agenda a cada 15 segundos enquanto ativo. Se estiver fechado, o agendado depende da reabertura com internet. Mudanças de preço, saldo insuficiente ou cadastro desativado exigem revisão. A sugestão semanal só é enviada ao confirmar.
- Para um combo, monte os itens e defina o desconto em Programar ou criar promoção. O valor é fixo por pedido. Use Agenda e ofertas na tela inicial para desativar.
- Sugestões de compra usa sete dias de vendas confirmadas e soma a reserva mínima. Os vencimentos ficam nessa lista. Marcar boleto pago é um registro de conferência e não movimenta o banco. Cadastre o código de barras e os mínimos em Estoque → Ajustes e custo. No fechamento, cada leitura acrescenta uma unidade.
- Em Caixa → Movimentos e resumo, registre a abertura, entradas avulsas, retiradas e despesas em dinheiro. Feche após conferir todos os recebimentos. O esperado usa o dia da conferência do dinheiro do entregador. A contagem salva não impede novos lançamentos. Confira diferenças posteriores pela auditoria. O CSV usa centavos e separador de ponto e vírgula.
- Em Relatórios, o saldo de contas e vales é o atual. O tempo de dívida estima a baixa dos débitos mais antigos primeiro. Sem pedidos considera clientes com intervalo máximo de nove dias entre as últimas duas compras.

## Android 2.0

Instale a atualização sobre o APK existente nos dois Androids. O Firebase nativo restaura a sessão. Ao reabrir, o aplicativo valida o perfil no servidor. Use Sair ao mudar de pessoa. Em Usuários, configure o telefone com DDD, ative alertas, confira a chave Pix no banco e, se desejar, crie um PIN local de quatro dígitos. Cada administrador configura o PIN em seu aparelho.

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

No celular, escolha Criar conta, informe esse e-mail e sua própria senha, abra o link recebido e toque em Já verifiquei meu e-mail. Verifique a pasta de spam. Se a conta já existir, use Esqueci a senha. Sem verificação, documento e liberação ativa, não há acesso interno. Ao digitar a senha, o login é confirmado por dois segundos.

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

## 7. Operação

- Em Estoque, registre a contagem inicial ou uma compra. Informe a marca, a quantidade e os vazios enviados. Se houver boleto, preencha o vencimento. O prazo de validade serve para conferência do lote.
- Nova entrega reserva os cheios. Selecione a marca para a troca ou o galão completo. Completo também consome um vazio do mesmo tamanho. A venda no balcão pode ser anônima e termina imediatamente.
- Em Clientes, adicione vales e configure os preços por produto. Os valores monetários são digitados em centavos. Para R$ 20,00 digite 2000. O vale é recebido na compra. No resgate, o produto tem prioridade sobre o crédito em reais. Confira a divisão antes de enviar. O QR estático não verifica o pagamento bancário.
- Em Minha rota, confirme a saída e depois a entrega. O padrão recolhe todos os vazios. Se nenhum voltou, toque em Não peguei o vazio. Para outras situações registre a ocorrência e avise a administração. A conferência de dinheiro fica restrita à administração.
- Em Entregas, confira pedidos, urgências, ocorrências e valores. No plano gratuito mantenha um administrador conectado com o app aberto. É esse aparelho que processa confirmações em transações, atualiza fiado e vales e dispara avisos de atraso. Sem ele, o check permanece na rota até a sincronização. Antes do fechamento, confira os retornos pendentes e divergências.
- Mapa e telefone dependem dos dados do cliente. Revise o pino antes de salvar. A cobertura do Street View varia. Para alertas, permita som e vibração e verifique Usuários → Testar notificação. O aceite do Expo não garante som físico.

## 8. Migração e segurança

O módulo migracao.cts usa o cliente REST autenticado da administração. A função migrate recebe o cliente, o ID do projeto e um booleano de gravação, falso por padrão. Execute primeiro em simulação. Não abra pedidos durante a atualização. O documento privado eventos/pilhas-v2 impede repetição e guarda os campos anteriores. A pilha de 20 L fica no documento base-1 e a marca base-2 mantém os cheios próprios. Para reverter, suspenda as vendas, confira movimentos posteriores, restaure apenas campos afetados com os saldos anteriores, publique as regras do commit anterior e reinstale a versão compatível. Nunca sobrescreva operações posteriores.

O Firestore mantém o cache local. Use bloqueio de tela e aparelhos confiáveis. As fotos ficam comprimidas no Firestore e consomem a cota gratuita. O entregador consulta as rotas atribuídas, suas mensagens e os contatos operacionais da administração. O PIN é uma proteção de interface. As regras do servidor controlam o acesso.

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
- [x] 17 testes Jest somente para cálculos. Verificação separada no emulador de regras com perfis sintéticos, incluindo tentativa de alteração de preço, leitura indevida, exclusão e retorno acima do pedido.
- [x] TypeScript estrito, lint, Expo Doctor e exportação do bundle Android.
- [ ] Antes do uso real, validar regras publicadas, login e troca de perfil em dois celulares, push com tela bloqueada, venda concorrente, cache, cancelamento e fechamento. O bundle local não é um APK.
- [ ] Revisar as dependências transitivas. Na revisão 2.2 restaram 8 alertas altos e 12 moderados do npm audit. Evite atualizações forçadas sem refazer os testes.

Detalhes de uso incluem saldo inicial separado de compras, reenvio de alerta sem duplicar venda e confirmação de preços dentro da transação. Evoluções prioritárias são homologar os fluxos em dois aparelhos, paginar o histórico conforme o volume crescer e adicionar conciliação de devoluções antigas de vasilhames.

### Interface

Barlow local 500/700/900. Título 32/41, subtítulo 24/31, ação 18/23 em negrito, corpo 18/23 e legenda 16/21. Espaçamento entre letras de −0,45 nos títulos e zero no corpo. O arquivo src/constants/cores.ts reúne as cores e escalas. Botões de 56 px em azul para ações, laranja para seleção e branco para ações secundárias. Campos têm rótulo e foco, cartões agrupam comandas, selos destacam preços e avisos. Cabeçalho com retorno nativo, ações no fim do fluxo. Margens de 16 px no celular e 32 px a partir de 600 px, com largura máxima de 800 px.

### Versões diretas

Node 24.22.3 e dependências fixadas no package-lock.json.

~~~text
@date-fns/tz@1.5.0
@expo-google-fonts/barlow@0.4.1
@hookform/resolvers@7.1.1
@react-native-async-storage/async-storage@2.2.0
@react-native-firebase/app@26.4.0
@react-native-firebase/auth@26.4.0
@react-native-firebase/firestore@26.4.0
@types/jest@29.5.14
@types/react@19.2.18
date-fns@4.4.0
eslint@9.39.5
eslint-config-expo@55.0.1
expo@55.0.32
expo-camera@55.0.23
expo-clipboard@55.0.17
expo-constants@55.0.17
expo-crypto@55.0.19
expo-dev-client@55.0.41
expo-file-system@55.0.26
expo-font@55.0.8
expo-image-manipulator@55.0.21
expo-image-picker@55.0.24
expo-linking@55.0.17
expo-location@55.1.15
expo-notifications@55.0.27
expo-router@55.0.18
expo-secure-store@55.0.18
expo-sharing@55.0.25
expo-splash-screen@55.0.25
expo-status-bar@55.0.6
expo-system-ui@55.0.22
jest@29.7.0
jiti@2.7.0
lucide-react-native@1.97.0
prettier@3.10.3
react@19.2.0
react-hook-form@7.94.0
react-native@0.83.10
react-native-qrcode-svg@6.3.60
react-native-safe-area-context@5.6.2
react-native-screens@4.23.0
react-native-svg@15.15.3
react-native-webview@13.16.0
ts-jest@29.4.16
typescript@5.9.3
zod@4.6.7
zustand@5.1.1
~~~

### Arquivos versionados

~~~text
app
  (admin)
    ajuda.tsx
    base.tsx
  (entregador)
    ajuda.tsx
    carga.tsx
src
  components
    Help.tsx
  features
    entregas
      Shift.tsx
  lib
    backup.ts
    offline.tsx
  services
    turnoService.ts
.env.example
.gitignore
.npmrc
.prettierrc
README.md
app.config.ts
app.json
app
  (admin)
    _layout.tsx
    caixa.tsx
    cliente
      [id].tsx
    clientes.tsx
    entrada-estoque.tsx
    entrega
      [id].tsx
    entregas.tsx
    estoque.tsx
    fechamento.tsx
    inicio.tsx
    nova-entrega
      cliente.tsx
      pagamento.tsx
      produtos.tsx
    produtos-admin.tsx
    relatorios.tsx
    usuarios.tsx
  (auth)
    aguardando-liberacao.tsx
    criar-conta.tsx
    login.tsx
  (entregador)
    _layout.tsx
    entrega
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
migracao.cts
package-lock.json
package.json
src
  components
    BadgeStatus.tsx
    BotaoGrande.tsx
    BuscaCliente.tsx
    CampoDinheiro.tsx
    CardEntrega.tsx
    EstadoVazio.tsx
    IrAoDestino.tsx
    Marca.tsx
    ModalConfirmacaoSegurar.tsx
    Photo.tsx
    Pix.tsx
    SeletorQuantidade.tsx
  constants
    adaptive.png
    agua10.png
    agua20.png
    agua5.png
    carvao.png
    copos.png
    cores.ts
    icone.png
    marca.png
    p13.png
    p45.png
    pacote.png
    produtosIniciais.ts
  features
    auth
      Form.tsx
      Pin.tsx
      useAccess.ts
    caixa
      Day.tsx
      Drawer.tsx
    clientes
      Editor.tsx
      Map.tsx
      Wallet.tsx
    entregas
      Agenda.tsx
      Chat.tsx
      Options.tsx
      Queue.tsx
      cart.ts
    estoque
      Control.tsx
      Count.tsx
      Forecast.tsx
      Loss.tsx
    fiado
      Payment.tsx
    produtos
      Editor.tsx
    usuarios
      Settings.tsx
      Users.tsx
  lib
    calculos.test.ts
    calculos.ts
    export.ts
    firebase.ts
    formatacao.ts
    notificacoes.ts
    pix.ts
  services
    authService.ts
    clienteService.ts
    entregaService.ts
    estoqueService.ts
    fiadoService.ts
    produtoService.ts
    usuarioService.ts
  stores
    sessaoStore.ts
  types
    index.ts
tsconfig.json
~~~

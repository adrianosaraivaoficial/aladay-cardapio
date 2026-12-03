# Redesign da área de membros da Aladay

## A. Diagnóstico e preparação

O checkout partiu de `ca4302a`. O checkpoint `6a23037` registra a árvore de trabalho inicial, inclusive os arquivos locais da demo. A árvore continha alterações locais em demo, landing, configuração de testes e roteamento. O trabalho usa a árvore existente e preserva esse conjunto.

React, TypeScript, Vite e Tailwind compõem o frontend. O projeto já usa Lucide e Recharts. `App.tsx` controla sessão, assinatura, restaurante, hidratação de dados e a navegação principal. `RestaurantAdminView.tsx` concentra os módulos internos e suas ações. A apresentação anterior misturava cabeçalho público, barra operacional, abas horizontais e rodapé comercial. Catálogo e categorias compartilhavam uma aba longa. Os relatórios concentravam a primeira visão de indicadores. As cores e os espaçamentos variavam entre módulos.

| Superfície | Inventário inicial |
| --- | --- |
| Operação | KDS, catálogo com produtos e categorias, mesas, prévia e cardápio público, horários |
| Canais | WhatsApp/Evolution, iFood, modelos de notificações |
| Inteligência | Importação assistida, analytics, complementos e avaliações |
| Gestão | CRM, relatórios, assinatura/Asaas/Pix, configurações, console global |
| Conta e entrada | Perfil e sessão no portal de autenticação, onboarding de cadastro |
| Ferramentas auxiliares | Calculadora e diagramas em visualizações existentes no App |

As capturas usam Chrome local com respostas de API interceptadas e dados sintéticos de um restaurante, em 1440 × 900. O registro inicial cobre [catálogo](member-area/antes-catalogo.png), [pedidos](member-area/antes-pedidos.png) e [relatórios](member-area/antes-relatorios.png).

## Plano

Consolidar tokens e componentes da interface, encaixar os módulos existentes no layout autenticado, construir a visão operacional com as fontes atuais, ajustar catálogo e KDS, e validar por papel, tema e viewport.

## B. Fundação visual

A interface usa a fonte sem serifa já definida pela aplicação, com uma escala maior para títulos, indicadores e navegação. A identidade combina o símbolo oficial da Aladay com superfícies brancas, acento roxo, bordas discretas e seleção em lilás. A paleta escura define superfícies, bordas, texto e cores semânticas próprios. O usuário pode escolher claro, escuro ou sistema. O navegador memoriza a preferência e acompanha mudanças do sistema quando essa opção está ativa.

A fundação compartilhada oferece classes para cartões, cabeçalhos, botões, feedback assíncrono, estados vazios e formulários. Os módulos existentes recebem a paleta por meio de tokens limitados ao painel. O diálogo nativo padroniza o cadastro de produtos e categorias, com foco inicial, navegação por teclado e fechamento por Escape. Os módulos com componentes próprios de integração e publicação conservam seus formulários e fluxos.

## C. Layout e acesso

A navegação de 252 px agrupa Operação, Canais e Gestão. O modo recolhido usa 76 px, ícones Lucide, nomes acessíveis e dicas nativas. Em tablet e celular, o menu usa um diálogo com foco contido e devolve o foco ao acionador ao fechar. O cabeçalho identifica o módulo e oferece acesso ao tema e à conta. O perfil apresenta os dados da sessão, permite trocar de conta no portal existente e usa o fluxo atual de saída.

O proprietário vê o restaurante vinculado à sessão. Se o cache tiver outro estabelecimento, o painel carrega o restaurante da sessão antes de exibir os módulos. A cozinha acessa pedidos e sua conta. O Super Admin mantém o console global e o seletor de restaurantes. A autorização no servidor continua sendo aplicada pelas rotas existentes.

## D. Visão geral

A abertura para proprietários combina saudação, fila de pedidos, atalhos e pedidos recentes. Com catálogo publicado vazio, a ação principal leva ao cadastro. Quando faltar uma categoria, abre primeiro o formulário de categoria.

| Indicador | Fonte e critério |
| --- | --- |
| Pedidos de hoje e concluídos | Pedidos do restaurante retornados pela API, com data no fuso do navegador. Concluídos usam o estado `delivered`. |
| Pedidos em andamento | Estados `received`, `confirmed`, `preparing` e `ready` na resposta de pedidos. |
| Faturamento e ticket do dia | Total e média de pedidos pagos criados no dia. Pagamento confirmado usa `paid_online` ou `paid_on_delivery`, excluindo pedidos cancelados. |
| Produtos ativos | Produtos disponíveis no catálogo publicado. |
| Clientes cadastrados | Registros retornados pelo CRM do restaurante. |
| WhatsApp | Estado armazenado na configuração do estabelecimento. |

O painel indica carregamento e indisponibilidade quando a fonte falha. A API de pedidos entrega até 100 registros recentes. Ao atingir o limite, a interface sinaliza a janela disponível nos indicadores do dia. O retorno autenticado de pedidos ganhou o campo opcional `createdAtIso`, que permite usar a data completa na visão geral, nos relatórios e no relógio do KDS. Os campos de horário anteriores continuam disponíveis aos consumidores da API.

## E. Módulos internos

- **Pedidos** ganhou cabeçalho do módulo, badges com os estados reais, colunas adaptadas ao espaço disponível e contraste revisado nos indicadores de SLA.
- **Cardápio digital** reúne horário, pareamento, cópia do link e abertura pública. **Produtos** recebeu busca rotulada, ações agrupadas, estados vazios e formulário acessível. **Categorias** ganhou entrada própria com a edição e a ordenação existentes.
- **Mesas e QR Codes, CRM, WhatsApp, iFood, Inteligência, Relatórios, Assinatura e pagamentos, Configurações e console global** adotam a mesma navegação, cabeçalho e paleta. Os gráficos de relatórios usam tokens de cor para eixos, grade e dicas.
- **Minha conta** traz os dados autenticados e ações da sessão. O cadastro inicial e as ferramentas auxiliares continuam nas visualizações que já existiam. A plataforma oferece o módulo Inteligência; a navegação usa os módulos realmente disponíveis nesta instalação.

### Arquivos da entrega

| Arquivo | Alteração |
| --- | --- |
| `src/components/members/MemberShell.tsx` | Layout autenticado, navegação, seleção de empresa, conta, tema e drawer. |
| `src/components/members/MemberOverview.tsx` | Visão operacional e indicadores. |
| `src/components/members/MemberDialog.tsx`, `OrderStatusBadge.tsx` | Diálogo acessível e identificação de estados. |
| `src/components/members/member-tokens.css`, `members.css` | Paletas, componentes e regras responsivas limitadas ao painel. |
| `src/components/RestaurantAdminView.tsx` | Integração do layout com módulos existentes, catálogo, formulários e KDS. |
| `src/components/AuditedDashboardView.tsx` | Contraste dos gráficos e data completa para relatórios. |
| `src/App.tsx`, `src/types.ts`, `server.ts` | Fontes dos indicadores, resolução do restaurante da sessão e campo opcional de data. |
| `tests/e2e/intelligence.spec.ts` | Testes de regressão do painel e ajuste de sincronização no teste de sessão. |
| `docs/reports/member-area/` | Capturas comparativas. |

### Comparativo visual

| Tela | Antes | Depois |
| --- | --- | --- |
| Catálogo | [Catálogo](member-area/antes-catalogo.png) | [Produtos](member-area/depois-catalogo.png) |
| KDS | [Pedidos](member-area/antes-pedidos.png) | [Pedidos](member-area/depois-pedidos.png) |
| Relatórios | [Relatórios](member-area/antes-relatorios.png) | [Claro](member-area/depois-relatorios.png) · [Escuro](member-area/depois-relatorios-escuro.png) |
| Visão geral |  | [Claro](member-area/depois-visao-geral.png) · [Escuro](member-area/depois-visao-geral-escuro.png) |
| Celular |  | [Visão geral escura](member-area/depois-mobile-escuro.png) · [Menu](member-area/depois-menu-mobile.png) |

## F. Validação final

| Verificação | Resultado local |
| --- | --- |
| Build, lint e TypeScript | `npm run build`, `npm run lint` e `git diff --check` passaram. |
| Testes unitários | 44 passaram. |
| Integração | 22 passaram no PostgreSQL descartável e com os serviços de teste da suíte. |
| Navegação e regressão E2E | 13 passaram no Chrome. Os dois cenários do painel passaram novamente após o ajuste final de vínculo do restaurante. A cobertura inclui sessão HttpOnly, publicação dos catálogos, CRM, Inteligência, relatórios, feedback e entrada pelo site público. |
| Permissões e isolamento | O teste confere bloqueio de pedidos de outro estabelecimento, vínculo da cozinha mesmo com outro restaurante no cache e seleção autorizada pelo Super Admin. |
| Responsividade | Visão geral, Produtos e Pedidos verificados em 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 e 360 × 800. Os demais módulos foram abertos a 360 px. |
| Temas | Preferência escura persistente após recarregar e atualização automática nas duas direções ao selecionar Sistema. |
| Acessibilidade | Axe-core nos principais módulos e formulários em dois temas, e no drawer móvel. Zero violações detectadas em 15 verificações. Alguns elementos de contraste exigem inspeção manual. Playwright também verificou foco inicial, Escape e restauração de foco no drawer, além do foco e do Escape no cadastro. |
| Demo isolada | 5 de 6 passaram. O teste com IndexedDB indisponível também falhou no checkpoint inicial. O teste espera um botão desabilitado e o botão está ausente nesse estado da demo. |

O teste de integração precisa do schema completo no banco descartável. A primeira tentativa encontrou tabelas de Inteligência ausentes. Aplicar as migrações existentes nesse banco resolveu a inicialização. Os casos de navegador aguardam o carregamento do app antes de autenticar e isolam o limite de login por cenário na base de teste. As capturas da demo que a suíte regravou foram restauradas do checkpoint inicial e verificadas byte a byte.

### Prontidão para homologação

**A área de membros está pronta para homologação funcional em ambiente de teste.** Os fluxos com provedores externos ainda requerem credenciais de sandbox para uma validação de ponta a ponta. A visão operacional tem a janela de 100 pedidos da API atual. Os relatórios já existentes continuam disponíveis para análise detalhada. O trabalho foi concluído no checkout local, sem publicação, push, mudança de infraestrutura ou alteração de schema para o redesign.

## Execução local

Instale as dependências e configure um PostgreSQL local com base em `.env.example`. Use um usuário e um banco locais. Para inicializar o schema, configure `MIGRATION_DATABASE_URL` com esse banco e execute:

```sh
npm run db:preflight
npm run db:migrate -- --confirm-database=aladay_local
npm run dev
```

Substitua `aladay_local` pelo nome exato do banco configurado. Abra o endereço local exibido pelo servidor, entre com uma conta de teste vinculada a um restaurante com acesso vigente e acesse **Meu painel**.

Para validar com PostgreSQL, configure `TEST_DATABASE_URL` com um banco descartável local cujo nome termina em `_test`. Inicialize o schema completo antes de rodar a suíte de integração. O mesmo conjunto de comandos também verifica o frontend:

```sh
npm run lint
npm run build
npm test
npm run test:integration
npm run test:e2e
```

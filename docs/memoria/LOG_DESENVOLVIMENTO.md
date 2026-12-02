# Log de desenvolvimento: Hospetse Mobile

Histórico das atividades **concluídas**, da mais antiga para a mais recente. Acrescente a entrada nova no fim. Decisões ficam no `DECISOES_TECNICAS.md` (cite a DT), e pendências no `PROXIMOS_PASSOS.md`.

Modelo de entrada:

```markdown
## AAAA-MM-DD: <título curto> (#task)
- **Objetivo:**
- **Arquivos:** criados / alterados / removidos
- **O que mudou:**
- **Decisões:** DT-NN
- **Verificação:** comando e resultado real (não registre teste que não rodou)
- **Problemas e soluções:**
- **Ficou pendente:**
- **Commits / PR:**
```

---

## 2026-10-26: Base do app e cadastro integrado ao Auth (#268, PR !18)
Trabalho de outra pessoa do time, registrado aqui só como contexto. Os detalhes estão na descrição do PR !18.
- **O que trouxe:**
  - Telas de login, cadastro, código e recuperar senha.
  - Cadastro integrado ao Auth (`request-pin` e `register`).
  - Tokens no SecureStore, `SignupContext` e reenvio do código com contador de 60 s.
  - Home provisória com skeleton.
  - 19 testes Jest.
- **Pendências declaradas no PR:** remover o atalho temporário da Home quando a #261 for integrada; configurar o ESLint no mobile.

## 2026-10-28: Tela Home, primeira versão (#472)
- **Objetivo:** implementar a Home a partir do print de referência e da task HSP-PBI-010-TSK-01.
- **Arquivos:**
  - Criados: `src/app/home.tsx`, `src/components/SearchBar.tsx`, `FilterChip.tsx`, `PetCard.tsx` e `BottomTabBar.tsx`.
  - Alterados: `src/constants/theme.ts` (só acréscimos), `src/app/index.tsx` e `src/app/codigo.tsx` (navegação até a Home).
- **O que mudou:**
  - Cabeçalho, busca, filtros, listas "próximos de você" e "Mais populares" e barra inferior.
  - Os ícones eram feitos com Views e glifos Unicode, porque não havia biblioteca de ícones instalada.
- **Verificação:** `tsc --noEmit` sem erros.
- **Problemas e soluções:**
  - `npx tsc` tentou baixar um pacote errado chamado `tsc`. Solução: rodar `npm install` e usar `node_modules\.bin\tsc`.
  - Não há ESLint configurado, então o lint não rodou.

## 2026-10-28: Ícones Material Symbols, ajustes de layout e tsconfig (#472)
- **Objetivo:** trocar os ícones pelos do Google Fonts e aproximar o layout da referência.
- **Arquivos:**
  - Criado: `src/components/Icon.tsx`.
  - Alterados: componentes da Home, `theme.ts`, `tsconfig.json` e `package.json`/`package-lock.json` (entrou o `react-native-svg`).
- **O que mudou:**
  - Chips com largura igual.
  - Cards com tamanhos `large` e `small` e largura proporcional à tela.
  - Abas com ícone e nome.
  - Preço com "/diário".
  - `tsconfig.json` com `include` explícito e alias `@/*`.
- **Decisões:** DT-01, DT-04 e DT-08.
- **Verificação:**
  - `tsc --noEmit` sem erros.
  - `npx expo export --platform web` gerou o bundle da rota `home`.
- **Problemas e soluções:** o TypeScript 6 rejeitou o `baseUrl` por estar deprecado. Ele foi removido, e o `paths` continua funcionando.

## 2026-10-28: Branch e padrões de git (ADR-014)
- **Objetivo:** criar a branch no padrão da ADR-014 e guardar as regras para as próximas tasks.
- **Arquivos:** criado `.kiro/steering/git-workflow.md`.
- **O que mudou:**
  - Branch `feature/472-implementar-a-tela-home-no-mobile` criada a partir da `develop`.
  - Primeiro commit, `d41b22f`, com push.
- **Decisões:** DT-09.
- **Problemas e soluções:** o e-mail do git era um valor de exemplo. A desenvolvedora corrigiu e refez o commit antes do push (o commit original `147d97c` foi substituído pelo `d41b22f`).

## 2026-10-29: Sombras, barra inferior e título por filtro (#472)
- **Objetivo:** atender ao feedback de que faltavam sombras, a barra inferior estava fora de proporção e o título da seção não mudava com o filtro.
- **Arquivos:** `home.tsx`, `BottomTabBar.tsx`, `FilterChip.tsx`, `PetCard.tsx`, `SearchBar.tsx` e `theme.ts`.
- **O que mudou:**
  - Sombras com `boxShadow`.
  - Barra inferior com 64 de altura, abas de largura igual, item ativo de 52×48 e ícones de 20px.
  - Sino cinza.
  - Título da seção conforme o filtro.
  - Listas horizontais sem a sombra cortada.
- **Decisões:** DT-02 e DT-05.
- **Verificação:**
  - `tsc --noEmit` sem erros.
  - Print da `/home` no Chrome sem janela: as sombras aparecem. O print saiu cortado à direita, então o sino e a barra inferior inteira **não foram conferidos visualmente**.
- **Commits:** `6bc1499`.

## 2026-10-29: Integração da develop e PR da Home (#472, PR !32)
- **Objetivo:** abrir o PR sem conflitos com a `develop`, que tinha recebido o PR !18.
- **Arquivos com conflito resolvido:** `codigo.tsx` (ficou a versão da `develop`), `home.tsx` (ficou a Home completa, agora lendo o `nome`), `theme.ts`, `tsconfig.json` e `package-lock.json` (gerado de novo).
- **Decisões:** DT-03, DT-06, DT-07 e DT-08 (revisada).
- **Verificação:**
  - Nenhum marcador de conflito sobrou, e o `tsc --noEmit` passou sem erros.
  - `jest`: 19 de 19 testes passando. Na primeira rodada, 2 testes estouraram o limite de 5 s enquanto o cache do Jest era montado.
- **Problemas e soluções:**
  - Um `git merge-tree` indicou que não havia conflito porque o código de saída lido era de outro comando. Ao conferir o conteúdo, os conflitos apareceram.
  - Lição: confira o resultado, não só o código de saída.
- **Commits / PR:**
  - `53e88e4`: merge da `develop`.
  - `53654bd`: `docs:` com os steerings.
  - Push feito, e o PR !32 foi aberto para a `develop`, com revisor definido e a task #472 vinculada.

## 2026-10-29: Memória persistente do projeto (#503)
- **Objetivo:** guardar contexto, decisões e pendências no repositório para retomar o trabalho em conversas novas.
- **Arquivos criados:**
  - `docs/memoria/CONTEXTO.md`, `LOG_DESENVOLVIMENTO.md`, `DECISOES_TECNICAS.md`, `PROXIMOS_PASSOS.md` e `INICIAR_CONTEXTO.md`.
  - Steerings `.kiro/steering/memoria-projeto.md` (sempre incluído) e `.kiro/steering/retomar-contexto.md` (manual).
- **Arquivo alterado:** `AGENTS.md` (seção nova "Project memory" no fim; o conteúdo do Expo não mudou).
- **Decisões:** DT-10.
- **Achado:** com o workspace aberto em `HOSPETSE`, o Kiro carregou só o `hospetse-mobile/AGENTS.md`. Os steerings de `hospetse-mobile/.kiro/steering/` não apareceram nas regras desta conversa.
- **Pesquisa feita:**
  - Recursos nativos do Kiro, pela documentação em kiro.dev: steering, AGENTS.md, Memory, hooks, specs e MCP.
  - Repositório `akitaonrails/ai-memory`: licença MIT, versão 3.2.10 de 2026-10-29, servidor em Rust com MCP e hooks, suporte ao Kiro CLI. Não foi instalado.
- **Verificação:** os arquivos foram conferidos contra o código atual. Não houve alteração de código nem de configuração do app.
- **Commit:** o time aprovou versionar a memória.
  - O primeiro commit foi feito na branch da #472 (`2f42cb3`, nunca enviado) e desfeito com `git reset --soft`, para o PR !32 ficar só com a Home.
  - Foi refeito na branch `docs/503-criar-a-memoria-persistente-do-desenvolvimento-no-mobile`, criada a partir da `develop`.
- **Ficou pendente:**
  - Push e PR da #503. Esse PR tem que ser mergeado **depois** do PR !32, porque a memória descreve a Home e os steerings dele.
  - Confirmação da regra de pastas fora de `src/` (DT-10).

## 2026-10-30: Merges da Home e da memória (PR !32 e PR !35)
- **O que aconteceu:**
  - O PR !32 (#472) foi mergeado na `develop` (`a3ca8f0`).
  - O PR !35 (#503) foi mergeado depois dele (`70de57c`), na ordem combinada.
- **Ficou pendente:**
  - Na #472, os critérios de aceite que ainda não foram feitos (veja o `PROXIMOS_PASSOS.md`).
  - Mudar o status das tasks no Azure Boards e registrar o tempo trabalhado. Isso cabe à desenvolvedora.

## 2026-10-30: Busca e filtros, modal (#477)
- **Objetivo:** implementar o modal de busca a partir dos 6 prints: Onde?, Para quando? (vazio e com período), Qual serviço? (vazio e com escolha) e Para quem?.
- **Arquivos:**
  - Criados: `src/components/SearchModal.tsx`, `FilterSection.tsx`, `Calendar.tsx` e `PetOption.tsx`, e `src/utils/calendar.ts`.
  - Alterados: `src/app/home.tsx`, `src/components/Icon.tsx` (3 ícones novos) e `src/constants/theme.ts` (só acréscimos).
- **O que mudou:**
  - O modal abre pela busca ou pela aba Buscar, e só uma seção fica aberta por vez.
  - **Onde?:** sugestões de cidade fixas.
  - **Para quando?:** calendário com check-in e check-out.
  - **Qual serviço?:** um serviço por vez.
  - **Para quem?:** pets de exemplo, e dá para desmarcar o pet escolhido.
  - **Buscar:** guarda os filtros na Home.
- **Decisões:** DT-11 e DT-12.
- **Verificação:**
  - `tsc --noEmit` sem erros e 19 de 19 testes Jest passando.
  - `expo export --platform web` gerou o bundle da rota `home`.
  - **Não verificado:** o visual. O servidor web foi iniciado para a desenvolvedora conferir. Não houve teste em aparelho e não foram criados testes novos.
- **Problemas e soluções:** a primeira rodada de typecheck e testes foi interrompida (`^C`). Rodando os dois separados, passaram.
- **Ficou pendente:** veja a #477 em `PROXIMOS_PASSOS.md`. O commit aguarda o retorno visual e a autorização.

## 2026-10-30: Busca reabre vazia e testes da busca (#477)
- **Objetivo:** atender ao retorno visual (a cidade escolhida continuava preenchida ao reabrir o modal) e criar os testes que o card pede.
- **Arquivos:**
  - Alterados: `SearchModal.tsx` (saiu a prop `initialFilters` e o formulário começa de `EMPTY_FILTERS`) e `home.tsx` (agora guarda `lastSearch`, e o campo não mostra mais a cidade).
  - Criados: `__tests__/calendar-test.ts` (7 testes) e `__tests__/search-modal-test.tsx` (9 testes).
- **Decisões:** DT-12, revisada.
- **Verificação:** `tsc --noEmit` sem erros e `jest` com 35 de 35 testes passando, em duas rodadas completas.
- **Problemas e soluções:**
  - O teste do fluxo completo (9 toques) estourou os 5 s padrão do Jest, e a falha deixou um toque pendente que derrubou o teste seguinte (`Pressability: Invalid signal`).
  - Solução: limite de 20 s só nesse teste.
  - Os testes do calendário usam o mês seguinte, para não depender da data de hoje.
- **Commits:** um `feat:` com o código e os testes e um `docs:` com a memória, autorizados pela desenvolvedora.
- **Ficou pendente:** push e PR. A correção de "reabrir vazia" foi coberta por teste, mas não foi conferida de novo na web.

## 2026-10-30: Validação do cadastro e login integrado ao Auth (#267)
- **Objetivo:** TSK-09 (validar o cadastro no app, com todos os erros de uma vez) e trocar o login provisório pelo login do Auth.
- **Arquivos criados:** `src/utils/validateSignup.ts`, `src/utils/validateLogin.ts`, `src/components/FieldError.tsx`, `src/components/ErrorModal.tsx`, `assets/pets.png`, `__tests__/validateSignup-test.ts` e `__tests__/login-test.tsx`.
- **Arquivos alterados:** `src/app/cadastro.tsx`, `src/app/index.tsx`, `src/services/auth.ts` (`login`), `src/utils/requestPinErrorMessage.ts` (títulos do modal), `src/constants/theme.ts` (só acréscimos), `__tests__/cadastro-test.tsx` e `__tests__/auth-service-test.ts`.
- **Decisões:** DT-13 e DT-14 (DT-06 parcialmente substituída). Criadas como DT-11 e DT-12 e renumeradas no merge do PR !47, que usou esses números antes.
- **Verificação:**
  - `tsc --noEmit` sem erros e 46 de 46 testes Jest passando. Na primeira rodada, o primeiro teste de 3 arquivos estourou o limite de 5 s enquanto o cache era montado.
  - `expo export` para Android e web sem erros.
  - Contra o Auth de produção: login sem conta respondeu 401 e e-mail inválido respondeu 400, como o app espera; `request-pin` respondeu 201.
  - **Não rodou:** o cadastro completo até a Home, porque o Auth de produção usa o `ConsoleEmailSender` e o PIN só aparece no log do servidor. Também não houve teste num aparelho.
- **Problemas e soluções:**
  - O tipo do `ref` do `TextInput` no React Native 0.88 é `TextInputInstance`, e não `TextInput`.
  - Conflitos ao integrar a `develop` (PRs !32 e !35): no `index.tsx` ficou o login integrado; no `theme.ts` ficaram os tokens das duas branches, sem mudar valores.
  - Segunda integração da `develop` (PR !47, busca): conflitos só na memória (`CONTEXTO`, `LOG` e `PROXIMOS_PASSOS`), com o texto das duas tasks mantido. O `theme.ts` juntou sem conflito. Depois do merge: `tsc --noEmit` sem erros, 62 de 62 testes e `expo export` sem erros.
- **Ficou pendente:** revisão do PR da #267 por outra pessoa, teste do cadastro com um PIN real e teste num aparelho.
- **Explicações para a banca:** os trechos que fogem do básico estão explicados em `docs/memoria/EXPLICACOES_CADASTRO_LOGIN.md`.
- **Commits:** `7b0e4b7` (validação do cadastro), `c4f8cb7` (login), `c4c0a72` (merge da `develop` com !32 e !35), `9a50f96` (memória e explicações) e o merge da `develop` com o !47. PR da #267 aberto para a `develop`.

## 2026-11-01: Merges do cadastro e do login (PR !52)
- **O que aconteceu:** depois da revisão, o PR !52 (#267, Murilo) foi mergeado na `develop` (`79b7a95`), sem fast-forward. Antes, ele trouxe a `develop` com o PR !47 e renumerou as decisões dele para DT-13 e DT-14.
- **Verificação:** na `develop` já mergeada, `tsc --noEmit` sem erros e 62 de 62 testes passando.
- **Problemas e soluções:**
  - O voto e a conclusão automática pelo MCP do Azure DevOps falharam ("Unexpected end of JSON input"). A desenvolvedora aprovou e concluiu pela página do PR.
  - Não deu para marcar "apagar a branch", porque isso exige a permissão de force push, que só o autor tem.
- **Ficou pendente:** o Murilo apagar a branch `feature/267-...` no servidor.

## 2026-11-01: Detalhe do Host, resultados e filtros (#480)
- **Objetivo:** fazer os 4 prints da #480: lista de resultados, filtros e detalhe do Host (em duas partes). A tela de filtros é da #477, mas foi feita aqui por decisão da desenvolvedora.
- **Arquivos criados:**
  - Telas: `src/app/host/[id].tsx` e `src/app/resultados.tsx`.
  - Componentes: `FiltersModal.tsx`, `PriceSlider.tsx`, `UserHeader.tsx`, `AmenityItem.tsx` e `OutlineButton.tsx`.
  - Dados e funções: `src/services/hosts.ts`, `src/constants/search.ts`, `src/constants/sampleData.ts` e `src/utils/searchParams.ts`.
  - Testes: `__tests__/host-details-test.tsx` e `__tests__/results-test.tsx`.
- **Arquivos alterados:**
  - `home.tsx`: usa o `UserHeader`, os cards abrem o detalhe e "Buscar" vai aos resultados.
  - `SearchModal.tsx`: o `ServiceType` passou para `constants/search.ts`.
  - `Icon.tsx`: 14 ícones novos.
  - `theme.ts` (só acréscimos) e `utils/calendar.ts` (`toIsoDate` e `fromIsoDate`).
- **Decisões:** DT-15, DT-16 e DT-17. DT-12 revisada.
- **Contrato conferido:** o `GET /api/v1/hosts/{id}` no OpenAPI do `hospetse-backend` (#479 em Done). A rota de busca (#476) estava Em Andamento.
- **Verificação:**
  - `tsc --noEmit` sem erros e 86 de 86 testes passando (15 novos).
  - Numa rodada, testes antigos do login e do cadastro estouraram o limite de 5 s enquanto o cache era montado. Na rodada seguinte, todos passaram.
  - As rotas `/resultados` e `/host/[id]` respondem no servidor web.
- **Não verificado:** a conferência visual dos resultados e dos filtros pela desenvolvedora e o teste num aparelho.
- **Problemas e soluções:**
  - Na primeira conferência, "Buscar" só fechava o modal, e o título não seguia o serviço. A solução foi a tela de resultados (DT-15).
  - Durante as edições, o servidor mostrou erros de atualização na Home (`USER is not defined`) por causa de estados intermediários do arquivo. O código final não usa mais esses nomes: basta recarregar a página.
- **Ficou pendente:** veja a #480 em `PROXIMOS_PASSOS.md`.

## 2026-11-01: Mensagem "Sem conexão" no login e no cadastro (#480)
- **Objetivo:** a desenvolvedora viu "Sem conexão" ao entrar na web.
- **Causa:**
  - Faltava o `.env.local`. Ele foi criado na máquina dela e fica fora do git.
  - O Auth não manda `Access-Control-Allow-Origin` para `localhost:8081`, então o navegador bloqueia a resposta.
  - O SecureStore não funciona na web.
- **O que mudou:** `isRequestError` e mensagens corretas para a falha ao salvar os tokens (DT-18).
- **Verificação:** 3 testes novos, e o login sem conta respondeu 401 no Auth de produção, chamado daqui.
- **Commit:** `177c961` (`fix:`), na branch da #480, conforme a opção (a) escolhida pela desenvolvedora.
- **Ficou pendente:** o CORS no Auth, com o time de back-end.

## 2026-11-01: Commits da #480 e parte mobile do bug #516
- **Contexto:**
  - A desenvolvedora aprovou o visual dos resultados, dos filtros e do detalhe.
  - O bug #516 ("Erro de conexão ao acessar a tela login") passou a ser dela, e a parte do mobile foi feita na branch da #480.
- **Arquivos do bug:** `.env.example` (novo, com `EXPO_PUBLIC_AUTH_URL`; o endereço não é segredo) e `README.md` (reescrito: como rodar, limites na web, variáveis, testes e como contribuir).
- **Conferido:**
  - O endereço do Auth no `.env.example` é o mesmo da página da Wiki "APIs publicadas - URLs e contratos".
  - O PR !55 do `hospetse-auth-service` (Lucas, CORS pela variável `CORS_ORIGINS`) estava aberto. Testado daqui, o Auth de produção ainda não mandava `Access-Control-Allow-Origin`.
  - A #476 foi mergeada no back-end (PR !53).
- **Commits:**
  - `3365963`: `feat:` da #480.
  - `6dd91c6`: `fix:` do #516.
  - `docs:` da memória.
  - O `177c961` (`fix:`, mensagem "Sem conexão") cita a #480, mas faz parte do #516. Isso é explicado no PR.
- **Ficou pendente:** push e PR, testar o CORS depois do deploy do PR !55 e a task da ADR-005 para os tokens na web.

## 2026-11-01: Merge da #480 e repositórios do back-end ao lado
- PR !57 (#480 e parte mobile do #516) mergeado na `develop` (`2c48eca`) pela desenvolvedora, aprovado pelo Raul. Pelo MCP, o merge falhou de novo ("Unexpected end of JSON input").
- `hospetse-backend` e `hospetse-auth-service` clonados em `HOSPETSE/`, ao lado do mobile, para ler as rotas reais. Rodar `git pull` antes de consultar. Não editar sem pedido.
- CORS publicado nos dois serviços para `http://localhost:8081` (PRs !55 e !56), conferido daqui.

## 2026-11-01: Integração da busca e do detalhe com o back-end (#518)
- **Objetivo:** trocar os dados de exemplo pelas rotas reais da #476 e da #479.
- **Arquivos:**
  - `services/api.ts`: `backendApi`, `refreshAccessToken` e `SessionExpiredError`.
  - `services/token-storage.ts`: `getAccessToken` e `getRefreshToken`.
  - `services/hosts.ts`: busca e detalhe pela API e `toSearchQuery`.
  - `app/resultados.tsx`: erro com "Tentar de novo", total da API e campos da resposta.
  - `components/PetCard.tsx`: aceita card sem foto.
  - `app/index.tsx`: aviso `sessao-expirada`.
  - `.env.example` e `README.md`: `EXPO_PUBLIC_API_URL`.
  - Testes: `__tests__/api-client-test.ts` (novo) e os testes de resultados e detalhe reescritos com o back-end simulado.
- **Decisões:** DT-19 e DT-20 (DT-17 substituída na busca e no detalhe).
- **Contrato lido no código do `hospetse-backend`:** `host-search-policy.js`, `host-search.controller.js` e `host-details.controller.js`. No `hospetse-auth-service`: `refresh-token.service.js`.
- **Verificação:**
  - `tsc --noEmit` sem erros e 95 de 95 testes passando.
  - As rotas publicadas respondem 401 sem token.
  - A desenvolvedora testou no Expo Go, com login real: busca, resultados, filtros, detalhe e o erro sem rede. Deu tudo certo.
  - Antes do commit, o back-end recebeu a agenda do Host (#482, PR !62). As rotas de busca e de detalhe e a lista `OCCUPYING` não mudaram, então não houve ajuste.
- **Problemas e soluções:**
  - Na repetição depois do refresh, o interceptor lia de novo o token antigo do SecureStore. Solução: ele pula a leitura nas chamadas repetidas.
  - A tela de resultados buscava duas vezes ao abrir, por causa do efeito que recomeçava os filtros. Solução: guardar o último serviço.
- **Commits:** `feat:` e `docs:` da #518.
- **Ficou pendente:**
  - Push e PR.
  - Os cards de exemplo da Home abrem um id que não existe na API ("Hospedagem não encontrada").
## 2026-11-01: Modal de rotina do Host (#519)
- **Objetivo:** mostrar a rotina diária e a garantia veterinária a partir do "Ler mais" da Rotina no detalhe do Host.
- **Branch:** `feature/519-implementar-o-modal-de-rotina-do-host-no-mobile`, a partir da `develop` (`69facdd`).
- **Arquivos:**
  - `components/RoutineModal.tsx` (novo): sobe por baixo, com "Rotina Personalizada", a quantidade de etapas, cada etapa com período, horário e descrição, o bloco "Garantia Veterinária Hospetse" com o selo "Protegido" e o botão "Fechar".
  - `components/Icon.tsx`: ícones `wb_sunny`, `wb_twilight`, `bedtime` e `verified_user`.
  - `services/hosts.ts`: tipo `RoutineStep` e o campo `routineSteps` em `HostExtras`, com 3 etapas de exemplo.
  - `app/host/[id].tsx` (código existente): o "Ler mais" da Rotina abre o modal, em vez de mostrar o resto da lista. Saiu o estado `showFullRoutine`.
  - `__tests__/host-details-test.tsx`: 2 testes (abrir e fechar o modal).
- **Decisão:** DT-21.
- **Verificação:** `tsc --noEmit` sem erros e 97 de 97 testes passando. A desenvolvedora testou no Expo Go e aprovou.
- **Commits:** `feat:` e `docs:` da #519.
- **PR:** !66.
- **Ficou pendente:** testar no Android, confirmar com a PO o texto da garantia e pedir os campos de rotina ao back-end.
## 2026-11-01: Tela de chat com o Host (#520)
- **Objetivo:** o Tutor abre, pelo detalhe do Host, uma conversa com o Assistente de IA e com o Host antes da reserva.
- **Branch:** `feature/520-implementar-a-tela-de-chat-com-o-host-no-mobile`, a partir da `develop` (`69facdd`). A #519 está em outra branch.
- **Arquivos:**
  - `app/chat/[id].tsx` (novo): cabeçalho com voltar, foto, nome, status e mais opções; faixa "Interesse em reservar"; mensagens separadas por dia; campo de mensagem.
  - `components/ChatBubble.tsx`, `BookingInterest.tsx` e `ChatInput.tsx` (novos).
  - `constants/sampleChat.ts` e `utils/chat.ts` (novos): conversa de exemplo, `formatTime`, `countNights` e `formatPrice`.
  - `components/Icon.tsx`: ícones `attach_file`, `mic`, `send`, `more_vert` e `smart_toy`.
  - `constants/theme.ts`: `chatImageHeight`, `chatImageWidth` e `chatInput` (só acréscimos).
  - Código existente: `app/host/[id].tsx` (o "Tire suas dúvidas" abre o chat e a tela lê o `petId`) e `app/resultados.tsx` (manda o `petId` ao detalhe).
  - Testes: `__tests__/chat-test.tsx` (novo, 9 testes) e 1 teste novo em `host-details-test.tsx`.
- **Decisão:** DT-22. O botão de ligar saiu, por decisão da desenvolvedora.
- **Verificação:** `tsc --noEmit` sem erros e 105 de 105 testes passando.
- **Problemas e soluções:** no iPhone, o teclado cobria as mensagens. Rolar a lista até o fim não bastou. Solução: tirei o `KeyboardAvoidingView` e passei a usar a altura do teclado como margem embaixo da tela (DT-22).
  - No Android, o teclado cobria o campo e as mensagens, porque a tela não encolhe no modo edge-to-edge. Solução: a mesma margem, agora calculada pela parte da tela que o teclado cobre, nos dois sistemas. A desenvolvedora testou de novo no aparelho e confirmou que o chat funcionou.
  - "O modal de rotina não abre no Android": o teste foi feito na branch da #520, que saiu da `develop` e não tem o modal (a #519 está em outra branch). Não é defeito do Android. Ainda não testado no Android.
- **Web:** a busca mostra "Algo deu errado", porque não há SecureStore no navegador (limite já conhecido, DT-19). A tela também não leva ao login com "sessão expirada", provavelmente porque o `clearTokens` falha na web (o SecureStore não existe no navegador). Isso não foi testado. Fica para a task de tokens na web (ADR-005).
- **Commits:** `feat:` e `docs:` da #520.
- **Ficou pendente:** testar o modal de rotina no Android depois do merge da #519, as rotas de conversa no back-end e tirar o "ligar" da descrição da task #520.
## 2026-11-01: Merge da #519 e da #520
- PRs !66 (modal de rotina) e !67 (chat) aprovados pelo Lucas Neo e mergeados pela desenvolvedora na `develop` (`4a806dd`). Antes, a branch da #519 foi trazida para a da #520, com o conflito de `docs/memoria/` e do teste do detalhe resolvido. Branches apagadas.
## 2026-11-01: Solicitação de hospedagem (#495)
- **Objetivo:** tela "Confirmar Reserva", aberta pelo "Solicitar reserva" do detalhe, com o sucesso e os modais de erro do protótipo.
- **Branch:** `feature/495-implementar-a-tela-de-solicitacao-de-hospedagem-no-mobile`, a partir da `develop` (`4a806dd`).
- **Arquivos novos:** `app/reserva/[id].tsx`; `components/ReservationSuccess.tsx`, `DateRangeModal.tsx` e `AddOnItem.tsx`; `services/reservations.ts` e `services/pets.ts`; `constants/addOns.ts`; `utils/validateReservation.ts` e `utils/money.ts`; `__tests__/reservation-test.tsx` (17 testes).
- **Código existente:** `app/host/[id].tsx` ("Solicitar reserva" abre a confirmação; o contexto da busca virou `searchContext`, usado também pelo chat); `components/PetOption.tsx` (aceita pet sem foto); `constants/theme.ts` (`successCircle`, `footerHeight` e `icon.huge`, só acréscimos); `test-utils/http.ts` (`apiError`); 1 teste novo em `host-details-test.tsx`.
- **Contrato lido no `hospetse-backend`:** `create-reservation.controller.js`, `create-reservation.service.js`, `availability.js`, `profile-policy.js` e `pet.controller.js`.
- **Decisão:** DT-23.
- **Verificação:** `tsc --noEmit` sem erros e 125 de 125 testes passando. A desenvolvedora testou no Expo Go (iPhone) com um Tutor com pets reais (Rex, Mia e Thor): a confirmação e o sucesso funcionaram.
- **Commits:** `feat:` e `docs:` da #495.
- **Ficou pendente:** push e PR; tela de Reservas do Tutor (PBI #199, sem task e sem rota no back-end); cadastro de pet; conclusão do perfil; serviços adicionais e horários na API.

## 2026-11-02: Sessão e confirmação após cadastro (#269)
- **Objetivo:** iniciar a sessão depois do `register`, carregar o perfil pelo `/me` e mostrar a confirmação antes da Home.
- **Arquivos:** criados `src/context/SessionContext.tsx`, `src/services/users.ts` e `src/services/token-storage.web.ts`; alterados `src/app/_layout.tsx`, `src/app/codigo.tsx`, `src/app/home.tsx`, `src/services/token-storage.ts`, `__tests__/codigo-test.tsx`, `package.json` e `package-lock.json`.
- **O que mudou:** tokens continuam no SecureStore no Android/iOS; na Web ficam apenas em memória. A tela do código consulta `/me` após salvar tokens, mostra sucesso e permite repetir a consulta sem encerrar a sessão. A Home usa o perfil carregado e informa quando a contratação exige completar o perfil.
- **Decisões:** DT-24.
- **Verificação:** `expo-doctor` 20/20, `npx tsc --noEmit`, Jest 126 de 126 e `npx expo export --platform web` concluídos.
- **Ficou pendente:** validação manual contra Auth Server e Back-end no navegador e Expo Go.
- **Commits / PR:** nenhum.

- **Correção posterior:** resultados passou a ler o nome do `SessionContext`, como a Home; avatar e cidade continuam de exemplo porque `/me` não fornece esses campos. O nome de exemplo só aparece quando não há sessão carregada.
- **Correção de runtime:** a leitura do nome na Home agora tolera estado ausente, e `getCurrentUser` rejeita resposta de `/me` sem `user.name`, perfil ou permissões antes de gravá-la no contexto. Assim, o fluxo mostra o erro recuperável do perfil em vez de quebrar a Home.

## 2026-11-02: Testes automatizados do fluxo de cadastro (#270)
- **Objetivo:** completar os cenários simulados de cadastro que ainda não estavam explícitos nos testes.
- **Arquivos:** `__tests__/cadastro-test.tsx` e `__tests__/codigo-test.tsx`.
- **O que mudou:** cobre `503` no pedido do PIN, `404` de PIN expirado no cadastro e `503` ao reenviar o PIN, preservando o código digitado.
- **Verificação:** `npx tsc --noEmit` sem erros e Jest com 133 testes passando.
- **Dependência:** PR !70 da #269 mergeado antes do rebase da branch de testes sobre a `develop`.
- **Commits / PR:** commits `test:` e `docs:`; PR pendente.

## 2026-11-04: Correção do teste de envio pendente do cadastro
- **Problema:** `cadastro-test.tsx` simulava uma request que nunca resolvia e aguardava `userEvent.press()`, mantendo o Jest preso no teste de toque duplo.
- **Correção:** o teste usa `fireEvent.press()` para iniciar o envio, uma Promise controlável e resolve a request depois das asserções de loading e toque duplicado.
- **Verificação:** teste isolado passou; suíte completa passou com 12 suítes e 133 testes.
- **Arquivos:** `__tests__/cadastro-test.tsx`.

## 2026-11-04: Feedback visual das regras de senha no cadastro
- **Objetivo:** mostrar em tempo real quais requisitos da senha foram cumpridos e permitir visualizar a senha durante o cadastro.
- **O que mudou:** `getPasswordRules` passou a devolver um objeto com quatro booleanos; `isStrongPassword` reutiliza esse objeto; `cadastro.tsx` mostra cada regra com estado visual e adiciona alternância mostrar/ocultar nos campos de senha e confirmação.
- **Testes:** adicionada cobertura do objeto de regras em `validateSignup-test.ts`.
- **Verificação:** `npx tsc --noEmit` sem erros e Jest com 134 testes passando.
- **Arquivos:** `src/utils/isStrongPassword.ts`, `src/app/cadastro.tsx` e `__tests__/validateSignup-test.ts`.

## 2026-11-04: Logout local e sessão do Mobile (#300)
- **Branch:** `feature/300-implementar-a-renovacao-de-sessao-e-o-logout-no-mobile`, criada sobre a branch da #299.
- **O que mudou:** `SessionContext` ganhou `logout`, que limpa o armazenamento da plataforma e o usuário em memória e nunca lança erro; Home e resultados exibem a ação `Sair`; sessão expirada limpa o contexto ao voltar para o login.
- **Refresh:** manteve o interceptor existente, com access token de 15 minutos, refresh rotativo de 30 dias, fila única e logout local quando o Auth recusa o refresh.
- **Decisão:** DT-25. A #297 (logout no Auth) está como Removed; comentário registrado na #300.
- **Testes:** `session-context-test.tsx` (logout limpa tokens e usuário, inclusive com falha no armazenamento); `login-test.tsx` (sessão expirada limpa o usuário); `results-test.tsx` e `home-test.tsx` (novo; "Sair" volta ao login só depois que o logout termina). API cobre refresh, falha, concorrência e redirecionamento.
- **Expo Go:** a desenvolvedora fez login e "Sair". Renovação conferida nos logs do Railway: login às 02:41 UTC; às 03:12 a busca recebeu 401, o app chamou `POST /api/v1/auth/refresh` (200) uma vez e repetiu a busca (200), sem pedir senha.
- **Visto fora do escopo:** `GET /api/v1/me/pets` respondeu 403 no detalhe do Host (token aceito, acesso negado). Não investigado.
- **Commit:** ainda não criado.
## 2026-11-01: Ajuste visual dos avisos de reserva (#489)
- **Objetivo:** aproximar os avisos de "Pet não permitido" e "Data indisponível" dos anexos da task #489.
- **Branch:** `feature/489-exibir-avisos-de-pet-nao-permitido-e-data-indisponivel-no-mobile`, a partir da `develop` (`4acac08`).
- **Arquivos:**
  - `components/ErrorModal.tsx`: fundo com BlurView e camada escura, card central com largura limitada e sombra, e ícone vetorial `pet_supplies`.
  - `components/Icon.tsx`: path oficial de `pet_supplies`.
  - `services/reservations.ts`: `VALIDATION_ERROR` de `petId` vira o aviso modal "Pet não permitido".
  - `app/reserva/[id].tsx`: texto e estado do novo aviso.
  - `package.json` e `package-lock.json`: `expo-blur` compatível com o SDK 58.
  - `__tests__/reservation-test.tsx`: atualiza o cenário de pet não permitido para verificar o modal.
- **Decisão:** DT-24.
- **Verificação:** `tsc --noEmit` sem erros, 17 de 17 testes da reserva passando e a suíte completa será conferida antes do commit.
- **Ficou pendente:** testar visualmente no Expo Go (iPhone e Android), conferir a web e commit/PR autorizados separadamente.
## 2026-11-02: Lista de solicitações pendentes do Host (#486)
- **Objetivo:** iniciar o fluxo do prestador com a fila de solicitações recebidas.
- **Branch:** `feature/486-implementar-a-lista-de-solicitacoes-pendentes-no-mobile`, a partir da `develop` (`26ebfa3`).
- **Arquivos:**
  - `app/reservas.tsx` (novo): consulta a API, total, cards, carregamento, vazio, erro com retry, pull-to-refresh e aba Reservas ativa.
  - `components/HostRequestCard.tsx` (novo): card adaptado da referência do Tutor para mostrar status, Tutor, pet, período, total e observações.
  - `services/hostReservations.ts` (novo): tipo separado `HostPendingReservation` e `listPendingHostReservations`.
  - `app/home.tsx` e `app/resultados.tsx`: a aba Reservas agora abre `/reservas`.
  - `__tests__/host-reservations-test.tsx` (novo, 5 testes).
- **Contrato usado:** `GET /api/v1/me/host/reservations?status=requested&page=1&pageSize=20`, dependência #485.
- **Decisão:** DT-26. Aceitar/recusar não entrou nesta task.
- **Verificação:** `tsc --noEmit` sem erros e 145 de 145 testes passando. Ainda não testado no Expo Go com uma conta Host.
- **Ficou pendente:** teste manual, commit e PR; detalhe e decisões do PBI #042 em task posterior.
## 2026-11-02: Correções apontadas no PR !77 da #486
- **Correções:** `reservas.tsx` passou a usar `SafeAreaView` do `react-native-safe-area-context`; `HostRequestCard` passou a converter `createdAt` com `new Date()` antes de formatar o dia no fuso local do aparelho.
- **Testes:** acrescentado teste de timestamp local. `tsc --noEmit` sem erros e 146 de 146 testes passando.
## 2026-11-02: Aceitar e recusar solicitações do Host (#492)
- **Objetivo:** permitir que o Host aceite ou recuse uma solicitação pendente pela tela adaptada da referência do histórico do Tutor.
- **Branch:** `feature/492-implementar-as-acoes-de-aceitar-e-recusar-no-mobile`, a partir da `develop` após o merge do PR !77 (`986ed52`).
- **Arquivos:**
  - `app/reserva-host/[id].tsx` (novo): detalhe da solicitação, confirmação de aceite, recusa com motivo obrigatório, cuidados médicos e comportamento do pet.
  - `services/hostReservations.ts`: tipos de decisão, POST de aceite/recusa e mensagens dos conflitos.
  - `app/reservas.tsx`: cards agora abrem o detalhe.
  - `__tests__/host-reservation-decision-test.tsx` (novo, 4 testes).
- **Contrato:** `POST /api/v1/me/host/reservations/:id/accept` e `POST /api/v1/me/host/reservations/:id/reject` (#491).
- **Decisão:** DT-28.
- **Verificação:** `tsc --noEmit` sem erros e 150 de 150 testes passando. Ainda não testado no Expo Go com uma conta Host.
- **Ficou pendente:** teste manual, commit e PR.
## 2026-11-02: Agenda do Host (#483)
- **Objetivo:** permitir que o Host veja dias livres, bloqueados e ocupados e bloqueie/libere períodos.
- **Branch:** `feature/483-implementar-a-tela-de-agenda-do-host-no-mobile`, a partir da `develop` após o PR !78 (`b6eb43b`).
- **Arquivos:** `app/agenda-host.tsx`, `components/HostAgendaCalendar.tsx`, `services/hostAgenda.ts`, `app/reservas.tsx` e `__tests__/host-agenda-test.tsx`.
- **Contrato:** `GET /api/v1/me/host/agenda`, `POST /api/v1/me/host/agenda/blocks` e `DELETE /api/v1/me/host/agenda/blocks/{id}` (#482).
- **Decisão:** DT-29.
- **Verificação:** `tsc --noEmit` sem erros e 154 de 154 testes passando. Ainda não testado no Expo Go.
- **Ficou pendente:** teste manual, commit e PR.

## 2026-11-11: Lista e cadastro de pets (#371)
- **Objetivo:** implementar a lista e o cadastro de pets do Tutor e ligar o fluxo aos pontos existentes de busca, chat e reserva.
- **Arquivos:** criados `src/app/pets.tsx`, `src/app/pets/cadastro.tsx`, `src/components/TutorPetCard.tsx`, `src/constants/pets.ts`, `src/context/PetsContext.tsx` e `src/utils/validatePet.ts`; alterados o cliente de pets, layout, Home, resultados, chat, reserva, SearchModal e dados de exemplo.
- **O que mudou:** a lista usa `GET /api/v1/me/pets`; o cadastro valida e envia todos os campos suportados por `POST /api/v1/me/pets`; o novo pet entra no contexto imediatamente; a busca deixa de usar pets fictícios; o botão "Adicionar Pet" da reserva abre o cadastro; estados vazio, carregamento e erro seguem o padrão das telas existentes.
- **Decisões:** DT-31.
- **Verificação:** `npx tsc --noEmit` passou; `npx expo export --platform web` passou; `npm test -- --runInBand --testTimeout=15000` passou com 16 suítes e 150 testes.
- **Problemas e soluções:** os testes de Home e reserva renderizam telas sem o provider do Expo Router; `usePets` mantém um valor vazio compatível fora do provider, enquanto o app real usa `PetsProvider` no layout. O chat preserva pets de exemplo somente em `__DEV__` para links/testes antigos.
- **Ficou pendente:** validação manual no Expo Go com usuário autenticado e perfil de Tutor concluído; edição, remoção e foto de pet dependem de rotas/modelo no backend.
- **Commits / PR:** ainda não commitado nem enviado.

## 2026-11-14: Integração da tela de Perfil do PR 86
- **Objetivo:** revisar o PR 86 e atualizar a implementação local da #371 para que o Perfil use a lista e o cadastro reais de pets.
- **Arquivos:** adicionados `src/app/perfil.tsx`, `src/components/ProfileMenuItem.tsx` e `src/components/StatusPill.tsx`; alterados `Button`, `Icon`, `theme`, Home, resultados e reservas para suportar a nova rota e navegação.
- **O que mudou:** o Perfil foi incorporado sem a entrada de cadastro de Host; “Meus Pets” abre `/pets`; o Perfil, Home e resultados usam `PetsContext` no `SearchModal`; as abas Home, resultados e solicitações conseguem abrir `/perfil`.
- **Decisões:** DT-32.
- **Verificação:** `npx tsc --noEmit` passou; `npm test -- --runInBand --testTimeout=15000` passou com 16 suítes e 150 testes; `npx expo export --platform web` passou após a integração.
- **Ficou pendente:** validar visualmente no Expo Go e decidir a rota de reservas do Tutor.
- **Commits / PR:** nenhuma alteração foi commitada ou enviada.

## 2026-11-14: Minhas contratações no Mobile (#534)
- **Objetivo:** criar a porta de entrada das contratações do Tutor com dados simulados enquanto a API ainda não está disponível.
- **Arquivos:** criados `src/app/minhas-contratacoes.tsx`, `src/components/TutorReservationCard.tsx` e `src/services/tutorReservations.ts`; alterado `src/app/home.tsx` para o atalho da tela.
- **O que mudou:** estados de carregamento, vazio e erro; cards com Host, pet, período, valor e status; ações visuais de pagamento/acompanhamento; atalho para buscar hospedagem no vazio; contrato provisório separado do componente visual.
- **Decisões:** DT-34.
- **Verificação:** `npx tsc --noEmit` passou e o teste da Home passou. A integração real não foi validada porque a API do backend ainda não existe.
- **Ficou pendente:** testes específicos da nova tela, integração com a API HSP-PBI-046-TSK-01, pagamento, acompanhamento e chat pela contratação.
- **Commits / PR:** ainda não commitado nem enviado.

## 2026-11-14: Acompanhamento do serviço no Mobile (#543)
- **Objetivo:** criar a tela de acompanhamento do Tutor a partir do botão "Acompanhar" de Minhas contratações.
- **Arquivos:** criados `src/app/acompanhamento/[id].tsx` e `src/services/tutorTracking.ts`; alterado `TutorReservationCard` para abrir a rota nos status em andamento/concluído.
- **O que mudou:** timeline com Host, pet, período, status atual, eventos concluídos e próximos; estados de carregamento e erro; atualização periódica simulada a cada 30 segundos.
- **Decisões:** DT-35.
- **Verificação:** `npx tsc --noEmit` passou; `npm test -- --runInBand --testTimeout=15000` passou com 17 suítes e 154 testes; bundle web já validado na Task 534 antes da rota de acompanhamento.
- **Ficou pendente:** integração real depende do backend; validação manual no Expo Go; commit e PR.
- **Commits / PR:** ainda não commitado nem enviado.

## 2026-11-16: Solicitação de visita ou passeio no Mobile (#565)
- **Objetivo:** implementar o fluxo do Tutor para solicitar visita de Pet Sitter ou passeio de Pet Walker.
- **Branch:** `feature/565-implementar-a-solicitacao-de-visita-ou-passeio-no-mobile`, baseada no `develop` após o PR 106 (`89702bd`).
- **Arquivos:** criada a rota `app/solicitar-servico/[id].tsx`, os componentes `ServiceDateModal` e `ServiceRequestSuccess`, o serviço simulado `serviceRequests.ts` e os testes `service-request-test.tsx`; ajustados o detalhe do Host, os resultados, `TutorReservationCard` e o contrato simulado de `tutorReservations.ts`.
- **O que mudou:** a busca com Pet Sitter ou Pet Walker encaminha para a nova tela; o Tutor escolhe pet, data, horário e endereço, informa instruções quando estará ausente, vê medicamentos apenas quando o serviço simulado oferece o cuidado, confere o preço e cria uma solicitação com status `requested` em Minhas contratações.
- **Decisões:** DT-36.
- **Verificação:** `npx tsc --noEmit`, 21 suítes e 211 testes Jest, `npx expo install --check`, `npx expo-doctor` com 20/20 e `npx expo export --platform web` com 1031 módulos passaram. O export exibiu apenas a recuperação automática do cache do Metro.
- **Limite:** a solicitação ainda é simulada. A integração depende da TSK-01 do backend; nenhum backend foi alterado.
- **Ficou pendente:** validação visual no Expo Go, commit, push e PR, que dependem de autorização.

## 2026-11-28: Correções após revisão do PR 107 (#565)
- **O que mudou:** o fluxo passou a usar `providerType`, deixou de encaminhar o filtro de busca como tipo de prestador, passou a filtrar horários já passados no dia atual e ganhou o mapeamento provisório de erros do envelope do backend.
- **Também corrigido:** remoção do `serviceFromParam` duplicado, `notes` do simulado sem perda de informação e teste do tipo de prestador no detalhe.
- **Dependências registradas:** o detalhe real de cuidadores (#583), preços, medicamentos, horários, duração, endereço e códigos finais de erro dependem das tasks #564/#583. Nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit`, 21 suítes e 214 testes Jest, `npx expo export --platform web` com 1031 módulos passaram. `npx --yes expo-doctor@1.21.9` apontou 19/20 checks por versões do Expo já presentes na base (`expo`, `expo-router`, `jest-expo`), sem relação com as correções. O export exibiu apenas a recuperação automática do cache do Metro.
- **Ficou pendente:** validação visual no Expo Go, commit, push e PR, que dependem de autorização.

## 2026-11-16: Abrir o chat a partir da contratação no Mobile (#549)
- **Objetivo:** permitir que Tutor e Host abram a conversa ligada à mesma contratação.
- **Arquivos:** criado `src/services/tutorConversations.ts`; alterados `src/app/chat/[id].tsx`, `src/app/minhas-contratacoes.tsx`, `src/app/reservas.tsx` e `src/components/HostRequestCard.tsx`; criado `__tests__/tutor-conversation-test.tsx`.
- **O que mudou:** Minhas contratações passa `conversationId` ao chat; a fila do Host ganhou "Falar com o Tutor"; a conversa simulada usa a mesma chave para os dois participantes; mensagens novas respeitam o papel de Tutor ou Host.
- **Decisões:** DT-37.
- **Limite:** histórico e envio ainda são simulados até a TSK-02 do backend; nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit` e `node node_modules/jest/bin/jest.js --runInBand --testTimeout=15000` passaram com 22 suítes e 216 testes. Os testes direcionados da Task 549 também passaram.

## 2026-11-16: Mensagens em tempo real no Mobile (#552)
- **Objetivo:** implementar envio e recebimento de mensagens em tempo real a partir da conversa de uma contratação.
- **Branch:** `feature/552-implementar-o-envio-e-o-recebimento-em-tempo-real-no-mobile`, criada do `develop` após o merge do PR 107 (`db1ab83`).
- **Arquivos:** criado `src/services/tutorMessaging.ts`; alterados `src/app/chat/[id].tsx` e `src/components/ChatInput.tsx`; criado `__tests__/tutor-messaging-test.ts`.
- **O que mudou:** conexão simulada por `conversationId`, listeners compartilhados entre Tutor e Host, envio de mensagens sem recarregar, ciclo de abertura/fechamento da conexão e bloqueio de envio em contratação encerrada.
- **Decisões:** nova DT-38.
- **Limite:** WebSocket, autenticação, persistência e reconexão real dependem da TSK-01 do backend. Nenhum backend foi alterado.
- **Verificação:** testes direcionados passaram; falta concluir a validação completa, commit e PR.

## 2026-11-16: Pagamento com cartão e nova tentativa no Mobile (#531)
- **Objetivo:** implementar o pagamento de uma contratação aguardando pagamento.
- **Branch:** `feature/531-implementar-a-tela-de-pagamento-com-cartao-e-nova-tentativa-no-mobile`, criada do `develop` após o merge do PR 132 (`e1878fa`).
- **Arquivos:** criada `src/app/pagamento/[id].tsx`, `src/services/tutorPayments.ts` e `__tests__/payment-test.tsx`; alterada `src/app/minhas-contratacoes.tsx` e `src/services/tutorReservations.ts`.
- **O que mudou:** resumo da contratação, validação de cartão, tokenização simulada em memória, aprovação, recusa com nova tentativa, comprovante e mudança simulada para `confirmed`.
- **Decisões:** DT-39.
- **Limite:** SDK/API de pagamento real e contrato backend ainda dependem da TSK-01; nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit`, 24 suítes e 222 testes Jest passaram; `node node_modules/expo/bin/cli export --platform web` passou com 1033 módulos.

## 2026-11-29: Lista de notificações no Mobile (#556)
- **Objetivo:** implementar a lista de notificações do usuário no Mobile a partir do endpoint publicado pelo backend.
- **Branch:** `feature/556-implementar-a-lista-de-notificacoes-no-mobile`, criada sobre a versão mais recente da implementação Mobile (#531).
- **Arquivos:** criada a rota `src/app/notificacoes.tsx`, o componente `src/components/NotificationCard.tsx`, o serviço `src/services/notifications.ts`, a apresentação em `src/utils/notifications.ts` e os testes da tela e do serviço; alterados os pontos existentes do sino de notificações em Home, resultados, Perfil, painel do Anfitrião e `UserHeader`.
- **O que mudou:** consulta `GET /api/v1/me/notifications`, ordenação por data, textos locais por tipo, estados de carregamento, vazio, erro com retry e navegação por referência para contratação, conversa ou Perfil. Itens não lidos recebem destaque visual.
- **Decisões:** DT-40.
- **Limite:** a tela de contratação ainda é provisória, o chat ainda usa o transporte simulado e marcação como lida e push ficaram fora da Sprint 9. Nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit`, 26 suítes e 227 testes Jest e `npx expo export --platform web` passaram; o bundle foi gerado com 1039 módulos. `git diff --check` passou. A validação visual no Expo Go ainda não foi executada.
- **Commits / PR:** commit `62a001a` enviado ao remoto; PR !136 aberto para a `develop`.

## 2026-11-29: Correções de navegação após revisão do PR !136 (#556)
- **O que mudou:** notificações de contratação agora levam à fila do Host quando abertas no papel Host; notificações de conversa passam o `role` correto; no papel Tutor, o `hostId` é recuperado pela contratação simulada antes de abrir o chat.
- **Testes:** adicionados cenários de conversa do Tutor, contratação do Host e conversa do Host.
- **Verificação:** `npx tsc --noEmit`, 26 suítes e 230 testes Jest passaram; `npx expo export --platform web` passou com 1039 módulos.
- **Ficou pendente:** paginação, destaque da contratação específica e integração real do chat continuam fora da implementação provisória.

## 2026-11-29: Tratamento de erro ao abrir conversa (#556)
- **O que mudou:** falhas ao buscar a contratação simulada para resolver o `hostId` agora aparecem no `ErrorModal`, sem deixar o toque sem resposta.
- **Testes:** acrescentado cenário de falha ao abrir uma conversa do Tutor.
- **Verificação:** a suíte completa passou com 26 suítes e 231 testes.

## 2026-11-29: Check-out da hospedagem no Mobile (#546)
- **Objetivo:** implementar o check-out do Host na hospedagem em andamento.
- **Branch:** `feature/546-implementar-o-check-out-da-hospedagem-no-mobile`, criada da `develop` (`f0df472`). A #343 foi commitada localmente antes (`f8bbc12`, sem push).
- **Arquivos:** criados `src/app/hospedagem-ativa.tsx` (lista e check-out), `src/components/HostStayCard.tsx`, `src/components/ConfirmModal.tsx`, `src/constants/sampleHostStays.ts` e `__tests__/host-check-out-test.tsx`; alterados `src/services/hostReservations.ts`, `src/app/anfitriao.tsx` (card "Hospedagem ativa" leva à nova tela e perdeu subtítulo e selo), `src/components/ProfileMenuItem.tsx` (subtítulo opcional) e `src/app/perfil.tsx` (atalho temporário).
- **O que mudou:** a tela `/hospedagem-ativa` lista as hospedagens `checked_in`, pede confirmação por modal, tira a hospedagem da lista depois do check-out e mostra o erro do back-end em `ErrorModal`. A tela de Solicitações (`/reservas`) voltou a mostrar só as solicitações pendentes.
- **Decisões:** DT-42.
- **Limite:** os textos de erro são provisórios, porque o design não foi entregue. A API real é o padrão. Dados de exemplo só com `EXPO_PUBLIC_USE_SAMPLE_STAYS=true`. O atalho do Perfil só aparece em `__DEV__`. Nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit` passou; a suíte Jest completa passou com 28 suítes e 246 testes. A validação no Expo Go e no navegador ainda não foi feita pelo time.
- **Commits / PR:** nenhum commit ainda.

## 2026-11-29: Check-in da hospedagem no Mobile (#537)
- **Objetivo:** implementar o check-in do Host na hospedagem confirmada, a partir da data de início.
- **Branch:** `feature/537-implementar-o-check-in-da-hospedagem-no-mobile`, criada da `develop` depois do merge do PR 151 (`08e78e4`).
- **Arquivos:** alterados `src/app/hospedagem-ativa.tsx` (duas seções e confirmação do check-in), `src/components/HostStayCard.tsx` (botão de check-in e contato do Tutor), `src/services/hostReservations.ts` (lista de aceitas, check-in e erros) e criados `src/utils/hostStays.ts`, `src/constants/sampleHostStays.ts` (agora com a hospedagem confirmada), e os testes `__tests__/host-check-in-test.tsx`, `host-check-in-service-test.ts`, `host-stays-utils-test.ts` e `host-check-out-test.tsx` (ajustado).
- **O que mudou:** a hospedagem confirmada aparece em `Aguardando check-in`; o botão só aparece na data de início; depois da confirmação ela passa para `Em andamento` com telefone e endereço do Tutor.
- **Decisões:** DT-44.
- **Rotina:** criada a tela `/rotina/[id]` (registro simples da rotina do dia, #539), acessada pelo botão `Registrar rotina` das hospedagens em andamento. Validação em `src/utils/hostRoutine.ts`.
- **Limite:** os textos de erro são provisórios, até o design. Dados de exemplo só com `EXPO_PUBLIC_USE_SAMPLE_STAYS=true`.
- **Verificação:** `npx tsc --noEmit` passou; a suíte Jest completa passou com 31 suítes e 263 testes. A validação no Expo Go não foi feita.
- **Commits / PR:** pendentes.

## 2026-11-30: Completar perfil do Tutor no Mobile (#293)
- **Objetivo:** implementar o fluxo de completar o perfil do Tutor para liberar a contratação.
- **Branch:** `feature/293-implementar-a-edicao-de-dados-pessoais-no-mobile`, criada do `develop` após o merge do PR !136 (`f0df472`).
- **Arquivos:** criada a rota `src/app/perfil/editar.tsx`, o serviço `src/services/tutorProfile.ts`, a validação `src/utils/validateTutorProfile.ts` e os testes `__tests__/validateTutorProfile-test.ts`; alterado `src/app/perfil.tsx` para abrir o completar perfil somente para perfis incompletos.
- **O que mudou:** formulário completo com nome e e-mail somente leitura, preenchimento de CPF, data de nascimento, telefone, contato de emergência e endereço, validação por campo, integração com o PUT, recarregamento do `/me` após salvar e tratamento do teclado com `KeyboardAvoidingView`.
- **Navegação após salvar:** o formulário atualiza a sessão e deixa o `useEffect` redirecionar para `/perfil`; não chama `router.back()` em paralelo.
- **Decisões:** DT-41.
- **Limite:** o GET `/me` atual não devolve os campos completos do perfil; nesta primeira versão eles começam vazios e precisam ser preenchidos no completar perfil. A edição de perfis completos foi movida para a Sprint 10 pela PO. Nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit`, 27 suítes e 234 testes Jest e `npx expo export --platform web` com 1043 módulos passaram; `git diff --check` passou.
- **Commits / PR:** PR !148 aberto para a `develop`; a descrição será atualizada para o novo escopo.

## 2026-11-30: Formato de data de nascimento no Mobile

- **Branch:** `bugfix/datapicker`, criada da `develop` (`dd32940`).
- **O que mudou:** os formulários do Tutor e do pet aceitam `DD/MM/AAAA` com barras automáticas e enviam `AAAA-MM-DD` à API. A edição de pet preenche o campo no formato brasileiro a partir da data salva.
- **Colagem:** uma data completa colada em `AAAA-MM-DD` é convertida para exibição antes de aplicar a máscara, preservando dia, mês e ano.
- **Verificação:** teste de edição do pet cobre a exibição da data salva, a rejeição de um dia inválido, o formato enviado e a colagem de uma data ISO. Falta validar a digitação no Expo Go.

## 2026-11-30: Correção do loop de pets com perfil incompleto (Bug #605)
- **Objetivo:** impedir que o Tutor repita a tentativa de carregar ou cadastrar pets quando o perfil está incompleto e orientar o preenchimento do perfil.
- **Branch:** `fix/605-cadastrar-pet-fica-em-loop-quando-o-perfil-do-tutor-esta-incompleto`, renomeada localmente a partir da branch da #293.
- **Arquivos:** alterados `src/app/pets.tsx`, `src/app/pets/cadastro.tsx` e `src/app/perfil.tsx`; criado `__tests__/pets-profile-test.tsx`.
- **O que mudou:** erros 403 na lista e no cadastro de pets agora mostram "Voltar para o perfil" e usam `router.dismissTo('/perfil')`; "Completar perfil" passou para o primeiro card da seção de conta.
- **Decisões:** DT-43.
- **Verificação:** `npx tsc --noEmit`, `npm test -- --runInBand` (30 suítes, 252 testes), `npx expo export --platform web` e `git diff --check` passaram. `npx expo lint` não rodou porque o projeto não possui configuração de ESLint e a instalação foi recusada.
- **Problemas e soluções:** o botão "Tentar novamente" repetia a chamada 403 e mantinha o Tutor no fluxo; o erro agora oferece retorno direto ao Perfil.
- **Revisão do PR !158 (Murilo):** a checagem passou de "qualquer 403" para 403 com `code: PROFILE_INCOMPLETE`, num helper compartilhado (`src/utils/isProfileIncompleteError.ts`), para que `ACCOUNT_RESTRICTED` e outros 403 não levem ao perfil. O teste do cadastro tinha a asserção `Tente novamente` (sem efeito) e foi corrigido; entraram testes de 403 `ACCOUNT_RESTRICTED` na lista e no cadastro, que falham com a lógica antiga. Texto da DT-43 corrigido. Verificação: `tsc --noEmit` e 31 suítes com 255 testes passaram.
- **Ficou pendente:** validar visualmente no Expo Go.
- **Commits / PR:** commits `b61a208`, `4bf3910` e `db9e98b` enviados; PR !158 aberto para a `develop`, com o Bug #605 vinculado e atualizado após a integração da `develop`.

## 2026-11-30: Acesso ao Painel do Anfitrião pela API

- **Branch:** `bugfix/painel-de-anfitriao`, baseada na `develop` (`c90e9df`).
- **O que mudou:** o Perfil, a análise e o painel usam `GET /api/v1/me/host` como fonte do status. O painel exige aprovação e mostra o saldo retornado pela API. O card de ganhos mensais saiu até existir regra de cálculo.
- **Revisão:** corrigidos a tipagem e o mock de foco dos testes. O rascunho local é limpo ao trocar de conta, com teste de regressão.
- **Verificação:** typecheck, exportação web, `git diff --check` e 261 testes Jest em 31 suítes passaram.
- **Ficou pendente:** testar em aparelho com contas reais. O lint depende de configurar o ESLint no mobile.

## 2026-11-30: Registro da rotina diária no Mobile (#540)
- **Branch:** `feature/540-implementar-o-registro-da-rotina-diaria-no-mobile`, criada da `develop` (`dd32940`).
- **Arquivos:** criados `src/app/rotina/[id].tsx` (tela), `src/components/RoutineRecordCard.tsx` (registro que abre ao tocar), `src/components/TimeField.tsx` (hora pelo seletor do sistema), `src/services/hostRoutine.ts`, `src/utils/validateRoutine.ts`, `src/utils/routineRecords.ts` e três testes; alterados `hostReservations.ts` (`medications` no `HostStay`), `HostStayCard.tsx` e `hospedagem-ativa.tsx` (só o botão "Registrar rotina", tela do Murilo, #546) e `sampleHostStays.ts` (segunda hospedagem, com medicação).
- **Dependência:** `@react-native-community/datetimepicker` 9.2.1 (`npx expo install`, incluso no Expo Go; plugin no `app.json`).
- **Decisões:** DT-45. Passeio e banho por Sim/Não; campos de texto crescem com o conteúdo; registros do dia fechados pela hora.
- **Verificação:** `npx tsc --noEmit` passou; Jest completo passou; fluxo testado pelo Lucas no simulador iOS contra a API de produção, com `host.gatos@hospetse.dev` e três hospedagens `checked_in` criadas à mão no banco (marcadas `[teste #540]`).
- **Commits / PR:** ver o PR da #540.

## 2026-11-30: Denúncia, aviso de penalidade e conta restrita no Mobile (#417)
- **Branch:** `feature/417-implementar-a-denuncia-o-aviso-de-penalidade-e-as-mensagens-de-conta-restrita-no-mobile`, da `develop` (`dd32940`), na worktree `hospetse_v1/worktrees/mobile-417`.
- **Arquivos:** criados `src/components/PenaltyNoticeModal.tsx` (aviso em modal com fundo fosco, aberto pela Home), `src/components/ReportModal.tsx`, `src/services/reports.ts`, `src/services/penalties.ts`, `src/utils/accountStateMessage.ts` e quatro testes; alterados `src/app/index.tsx` (mensagens por estado da conta e limpeza do acesso), `src/app/home.tsx` (abre o aviso), `src/app/host/[id].tsx`, `src/app/chat/[id].tsx`, `src/components/ChatBubble.tsx`, `src/components/Icon.tsx` (`warning`) e `src/services/hosts.ts` (`userId?`).
- **Decisões:** DT-46.
- **Verificação:** `npx tsc --noEmit` passou; 34 suítes e 273 testes Jest passaram (já com a develop do PR 156); aviso conferido na web com `EXPO_PUBLIC_USE_SAMPLE_PENALTIES=true`. Contrato da #582 não existe no back-end; integração real não testada.
- **Commits / PR:** ver o PR da #417. A integração final do aviso e das mensagens de conta depende da #582.

## 2026-11-30: Pagamento e Minhas contratações pela API real (Bug #623)
- **Branch:** `fix/623-pagamento-no-mobile-simula-aprovacao-sem-chamar-o-back-end`, mesmo nome no mobile e no back-end.
- **Arquivos:** alterados `src/services/tutorPayments.ts`, `src/services/tutorReservations.ts`, `src/app/pagamento/[id].tsx`, `src/services/serviceRequests.ts`, `src/services/tutorConversations.ts` e a aba Reservas em `home.tsx`, `perfil.tsx`, `resultados.tsx` e `acompanhamento/[id].tsx`; criados `src/utils/reservationsTab.ts`, `test-utils/reservations.ts`, `__tests__/tutor-reservations-service-test.ts` e `__tests__/reservations-tab-test.ts`.
- **Back-end:** `GET /api/v1/me/contracts` passou a devolver `provider.city` e `provider.pictureUrl` (PR do back-end da #623).
- **Decisões:** DT-47.
- **Critérios do card acrescentados depois do PR:** chave nova depois da recusa, consulta do `pending`, perfil incompleto e conta inapta sem "Tentar novamente", cartão de débito (`pm_card_visa_debit`) e notificação abrindo o acompanhamento. Alterado também `src/app/notificacoes.tsx`.
- **Conta sem perfil de Tutor:** `reserva/[id].tsx` e `solicitar-servico/[id].tsx` mostravam "Algo deu errado" com "Tentar de novo" quando `/me/pets` respondia 403 `PROFILE_INCOMPLETE` (achado no teste com conta nova). Agora mostram "Cadastro incompleto" com o botão para `/perfil/editar`; o modal de envio da hospedagem também passou a levar ao perfil.
- **Verificação:** `npx tsc --noEmit` passou; 43 suítes e 340 testes Jest passaram. Fluxo testado pelo Lucas nos simuladores iOS contra o Railway: `tutor.completo@hospetse.dev` pediu reserva no Hotel Aberto, `host.aberto@hospetse.dev` aceitou, o pagamento com `4242…` aprovou e o webhook confirmou a contratação; pagamento repetido conferido no App (409, uma única cobrança no Stripe). Recusa (`pm_card_chargeDeclined`) e idempotência conferidas direto na API.
- **Problemas e soluções:** o webhook não chegava porque o endpoint tinha sido criado fora do modo de teste do Stripe; recriado no modo de teste com o `STRIPE_WEBHOOK_SECRET` no Railway. A chave `sk_test` do Railway também foi trocada.
- **Commits / PR:** ver o PR da #623.
## 2026-11-30: Cards da Home com dados reais
- **Objetivo:** trocar os cards fixos da Home (que abriam um id inexistente) por ofertas reais da API.
- **Branch:** `fix/home-dados-reais`, criada de `origin/develop` (`4ae8048`). O nome não segue o padrão com ID porque a task ainda não existe; renomear quando for criada.
- **Arquivos:** alterados `src/app/home.tsx` e `__tests__/home-test.tsx` (mock de `searchHosts`); criado `src/utils/popularHosts.ts`.
- **O que mudou:** a Home busca `GET /api/v1/hosts/search` sem filtros, mostra as ofertas e "Mais populares" (nota e avaliações), abre `/host/{hostId}` real e trata carregamento, erro com "Tentar de novo" e lista vazia. Título da seção passou para "disponíveis".
- **Decisões:** DT-50 (a DT-05 foi substituída em parte).
- **Limite:** Pet-Sitter e Pet-Walker ainda mostram as ofertas de hotel; ficam para depois do PR, quando o banco tiver esses prestadores. Avatar e cidade do cabeçalho continuam de exemplo. Nenhum backend foi alterado.
- **Verificação:** `npx tsc --noEmit` passou; suíte Jest completa passou com 30 suítes e 250 testes. Seis cenários da Home (dados da API, ordem de popular, `hostId` no toque, carregamento, erro com nova tentativa e lista vazia) foram verificados com um teste temporário, removido depois. Não testei contra a API real nem no Expo Go.
- **Commits / PR:** nenhum commit ainda.
## 2026-11-30: Saída do aviso de perfil no login
- **Branch:** `fix/home-dados-reais` (mesma da Home, a pedido; separar se a task pedir).
- **Problema:** depois do login, se o `GET /me` falhava, o aviso "Não foi possível carregar seu perfil" só tinha "Tentar novamente". Com a falha repetida, o aviso voltava sem parar, e o voltar do Android também tentava de novo.
- **O que mudou:** `ErrorModal` ganhou a segunda opção opcional (`secondaryButtonTitle` e `onSecondary`), que também responde ao voltar do Android. O login usa "Voltar ao login", que fecha o aviso e chama o `logout` da sessão (apaga os tokens). As outras telas não mudaram.
- **Verificação:** `npx tsc --noEmit` e a suíte Jest completa (30 suítes, 250 testes) passaram. A saída, a falha repetida e o aviso de senha errada sem a segunda opção foram verificados com um teste temporário, removido depois. Falta testar no Expo Go.
- **Limite:** a causa da falha do `/me` não foi investigada aqui. A `codigo.tsx` tem o mesmo aviso só com "Tentar novamente".
## 2026-11-30: Serviço da busca de cuidadores
- **Branch:** `fix/home-dados-reais`.
- **O que mudou:** criado `src/services/careProviders.ts` com `searchCareProviders` (`GET /api/v1/providers/search`), que envia `providerType`, `city` (sem o estado), `page` e `pageSize` 50 e, só quando têm valor, `neighborhood`, `petId` e `maxPrice`. Valida que a resposta tem `items` e `total`.
- **Limite:** nenhuma tela usa o serviço ainda. A API exige cidade e não devolve foto nem nota. A cidade dos cuidadores populados no banco não foi informada.
- **Verificação:** URL, parâmetros, resposta inválida e erro verificados com um teste temporário (4 casos), removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram. Não testado contra a API real.
## 2026-11-30: Pet Sitter e Pet Walker na Home
- **Branch:** `fix/home-dados-reais`.
- **O que mudou:** os chips Pet-Sitter e Pet-Walker chamam `searchCareProviders` com a cidade fixa São Paulo, informada pelo back-end como a cidade dos cuidadores de teste. Pet-Hotel continua em `/hosts/search`. Criado `src/utils/homeOffers.ts`, que converte hotel e cuidador para o mesmo formato de card; `popularHosts.ts` ficou só com a ordenação. `PetCard` ganhou `priceUnit` (padrão "/diário"), `rating` nulo esconde o selo e `onPress` ficou opcional.
- **Decisões:** DT-50 atualizada.
- **Limite:** os cards de cuidador não abrem detalhe nem têm foto ou nota. A cidade é fixa.
- **Verificação:** cinco cenários (hotel sem chamar cuidadores, sitter em São Paulo, walker e volta ao hotel, lista vazia e erro com nova tentativa) verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram. Não testado contra a API real.
## 2026-11-30: Detalhe de Pet Sitter e Pet Walker
- **Branch:** `fix/home-dados-reais`.
- **O que mudou:** `src/services/hosts.ts` ganhou o detalhe de cuidador (`GET /api/v1/providers/{id}`), usado quando `/hosts/{id}` responde 404, e a conversão `careToHostDetails`. A tela `src/app/host/[id].tsx` mostra preço por visita ou passeio, a seção "Serviço" e a "Área de atendimento", e esconde as seções sem itens. Os cards de cuidador da Home abrem `/host/{providerId}`. O teste do 404 em `__tests__/host-details-test.tsx` passou a esperar "Não encontrado".
- **Decisões:** DT-51.
- **Verificação:** walker, sitter, hotel sem mudança e erro 500 sem nova tentativa verificados com um teste temporário (4 casos), removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram. Não testado contra a API real nem no Expo Go.
## 2026-11-30: Solicitar serviço sem perfil de Tutor
- **Branch:** `fix/home-dados-reais`.
- **Problema:** em `solicitar-servico/[id].tsx`, quando `GET /me/pets` respondia 403 `PROFILE_INCOMPLETE` (conta sem Tutor, como a admin), a tela dizia "Não foi possível carregar os dados do prestador" e oferecia "Tentar de novo", que falhava sempre.
- **O que mudou:** novo estado `profile-incomplete`, identificado por `toServiceRequestError`. A tela mostra "Complete seu perfil de Tutor para solicitar um serviço", com "Completar perfil" (`/perfil/editar`) e "Voltar". Os outros erros não mudaram.
- **Verificação:** os dois casos verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram. Falta testar no app.
- **Limite:** se a conta tiver `profileStatus` completo sem Tutor (dado inconsistente), `/perfil/editar` volta para `/perfil`.
## 2026-11-30: Listas da Home em FlatList
- **Branch:** `fix/home-dados-reais`.
- **O que mudou:** as duas listas horizontais de cards da Home (ofertas e "Mais populares") passaram de `ScrollView` com `.map()` para `FlatList` horizontal, com `data`, `renderItem` e `keyExtractor` (`offer.key`, o id do serviço). Estilos e comportamento iguais. A rolagem vertical da tela continua num `ScrollView`.
- **Verificação:** ordem e limite de 10 cards nas duas listas, toque no hotel e no walker verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram.
## 2026-11-30: Preço real na solicitação de visita e passeio
- **Branch:** `fix/home-dados-reais`.
- **O que mudou:** `solicitar-servico/[id].tsx` deixou de usar os preços fixos (R$ 50 passeio, R$ 70 visita) e usa `lowestPrice(provider)`, o preço do serviço que vem do detalhe do prestador. Sem serviço ativo, o total mostra "Indisponível" e o envio não acontece. O teste existente passou a esperar o preço do prestador do fixture (R$ 50,00).
- **Verificação:** preço de um walker e prestador sem serviço verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (30 suítes, 250 testes) passaram.
- **Pendente:** o envio continua simulado. O `POST /api/v1/service-requests` exige endereço estruturado na área de atendimento, `endTime` na visita, medicamentos em lista estruturada e `Idempotency-Key`; o formulário atual não coleta esses dados.
## 2026-11-30: Solicitação real de visita e passeio
- **Branch:** `fix/home-dados-reais`, já atualizada com a `develop` até o PR !159.
- **O que mudou:** `src/services/serviceRequests.ts` troca a gravação simulada pelo `POST /api/v1/service-requests`. `solicitar-servico/[id].tsx` ganhou o endereço em campos, a duração da visita e o medicamento em campos. Criado `src/utils/serviceRequestForm.ts`. `__tests__/service-request-test.tsx` foi atualizado: endereço completo, corpo do POST da visita, passeio sem `endTime` e os códigos reais de erro.
- **Decisões:** DT-52.
- **Verificação:** cuidador com e sem medicação, cidade do prestador, `serviceId` real, erro de área e 409 verificados com um teste temporário (4 casos), removido depois; `npx tsc --noEmit` e a suíte completa (41 suítes, 323 testes) passaram. Não testado contra a API real.
## 2026-11-30: Fotos dos cards da Home
- **Branch:** `fix/home-dados-reais`.
- **Problema:** os cards de Pet Sitter e Pet Walker nunca tinham foto, porque `GET /providers/search` não manda imagem. Os cards de hotel usam a foto de perfil (`pictureUrl`) da busca; hotel sem foto de perfil ficava cinza mesmo com galeria, enquanto o detalhe mostrava a capa (`photos[0] ?? pictureUrl`).
- **O que mudou:** a Home, depois de carregar as listas, busca o detalhe (`/hosts/{id}` ou `/providers/{id}`) só dos cards sem foto, uma vez por prestador, com `getProviderPicture` em `src/services/hosts.ts`, e usa a mesma capa do detalhe. Falha nessa busca deixa o card com o fundo neutro. `src/utils/homeOffers.ts` ganhou `providerId`, `kind`, `offersWithoutImage` e `withPictures`.
- **Verificação:** hotel com e sem foto de perfil, walker com foto, sem foto e com erro verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (41 suítes, 323 testes) passaram. Não testado contra a API real.
- **Limite:** uma requisição a mais por card sem foto. O certo é a busca de cuidadores devolver `pictureUrl`: pedir ao back-end.
## 2026-11-30: Integração com o PR !162 antes do PR da Home
- **Branch:** `fix/home-dados-reais`, atualizada com a `develop` até o PR !162 (#623).
- **Conflitos resolvidos:** em `serviceRequests.ts` ficou o `POST` real, sem a lista simulada, porque Minhas contratações já lê `GET /api/v1/me/contracts` (DT-47). Em `solicitar-servico/[id].tsx` ficou a tela de perfil incompleto do #623 (`isProfileIncompleteError`, "Cadastro incompleto") no lugar da nossa, e o formulário novo do endereço, da duração e do medicamento. As DTs desta branch foram renumeradas para DT-50, DT-51 e DT-52, porque a `develop` já usava a DT-47.
- **Verificação:** `npx tsc --noEmit` e a suíte completa (43 suítes, 341 testes) passaram.
## 2026-11-30: Sem usuário de exemplo no cabeçalho
- **Problema:** no logout, o `SessionContext` zera o `currentUser` antes do `router.replace('/')`, e a Home e os resultados mostravam por um instante o `SAMPLE_USER` ("Murilo Barbosa", a foto do pravatar e "Em Maringá"). O mesmo acontecia em qualquer momento sem usuário na sessão.
- **O que mudou:** o `SAMPLE_USER` saiu de `src/constants/sampleData.ts`. Sem usuário, o nome fica vazio. O `UserHeader` aceita `avatarUri` e `city` nulos: sem foto mostra o ícone de pessoa, e sem cidade a linha não aparece. A Home e os resultados passam `null` nos dois, porque o `/me` ainda não manda foto nem cidade.
- **Verificação:** Home e resultados sem usuário e o Sair da Home verificados com um teste temporário, removido depois; `npx tsc --noEmit` e a suíte completa (43 suítes, 341 testes) passaram. Falta conferir no app.

## 2026-11-30: Alternância de papel na aba Reservas

- A aba exibe Tutor, Anfitrião, Pet Sitter ou Pet Walker conforme o perfil. O seletor fica disponível para prestadores aprovados com perfil de Tutor completo. A fila de Pet Sitter e Pet Walker usa o endpoint de solicitações do cuidador.
- A vista Tutor mostra um indicador durante a consulta e oferece nova tentativa quando a lista falha. TypeScript e 40 testes focados em reservas e notificações passaram. A conferência em aparelho ficou pendente.

## 2026-12-01: Conversa real pela API e pelo WebSocket (Bug #629)
- **Branch:** `fix/629-chat-no-mobile-e-simulado-e-nao-usa-o-websocket`, criada da branch da #623 (precisa do id real da contratação), com a `develop` integrada; mesmo nome no back-end.
- **Arquivos:** criados `src/services/conversations.ts`, `src/services/chatSocket.ts` e `__tests__/chat-socket-test.ts`; alterados `src/app/chat/[id].tsx`, `src/components/ChatBubble.tsx` (quem vê fica à direita, selo "Tutor"), `src/components/ChatInput.tsx` (sem anexo e áudio), `src/app/host/[id].tsx`, `src/app/minhas-contratacoes.tsx`, `src/app/reservas.tsx` e `src/app/notificacoes.tsx`; removidos `src/services/tutorMessaging.ts`, `src/services/tutorConversations.ts` e o teste do mock.
- **Junto:** "Ver minhas reservas" do sucesso da solicitação de hospedagem não fazia nada; abre Minhas contratações. Saíram `src/constants/sampleChat.ts`, `src/components/BookingInterest.tsx` e o teste do chat antes da reserva. A tela `/reservas` do Host ganhou "Aguardando pagamento" e "Confirmadas" (`hostReservations.ts`, `HostRequestCard.tsx` com o rótulo do estado).
- **Back-end:** conversa, histórico e `joined` devolvem `role` (PR do back-end da #629).
- **Decisões:** DT-53.
- **Verificação:** `npx tsc --noEmit` passou; 349 testes Jest passaram. No Railway: WebSocket validado por script (401 sem token, `NOT_JOINED`, `NOT_FOUND` para quem não participa, entrega em tempo real ao outro participante, reenvio com o mesmo `clientId` sem duplicar). Nos simuladores iOS: Host e Tutor trocando mensagens nos dois sentidos, com histórico ao reabrir.
- **Problemas e soluções:** o Host que abria a conversa pela notificação aparecia como Tutor, porque o papel vinha do parâmetro da rota; o back-end passou a devolver o papel.
- **Ficou pendente:** o lado certo pela notificação depende do back-end da #629 no Railway. Queda de conexão, 4001 e notificação abrindo a conversa só por teste automatizado.
- **Commits / PR:** ver o PR da #629.

## 2026-12-01: Cadastro de Pet Sitter e Pet Walker no Mobile (#635)
- **Branch:** `feature/635-implementar-o-cadastro-de-pet-sitter-e-pet-walker-no-mobile-reaproveitando-o-cadastro-do-host`, criada da `develop` (`7ff80e0`).
- **Arquivos:** criados `src/app/cadastro-host/tipo.tsx` e `__tests__/care-registration-test.tsx`. Alterados as telas `cadastro-host/index.tsx`, `fotos.tsx` e `analise.tsx`, `perfil.tsx` e `anfitriao.tsx`; `HostRegistrationContext`, `constants/hostRegistration`, `services/host-registration` e `host-submission`, `hooks/useHostProfile`, `utils/hostRegistrationMapping`, `validateHostRegistration` e `hostServerErrors`; `HostFormHeader` e `HostInviteCard`. Nos testes do Host mudou uma asserção (o GET `/me/provider` depois do 404 de `/me/host`), e o teste de pets ganhou o mock de `getProviderProfile`.
- **O que mudou:** o Perfil convida a ser Pet Sitter ou Pet Walker, a escolha do tipo abre as mesmas etapas do Host, e o rascunho, as fotos, os documentos (com a qualificação opcional) e a submissão vão para `/api/v1/me/provider`. Os erros do servidor, incluindo `kilometerRadius`, aparecem nos campos, na etapa certa.
- **Decisões:** DT-54.
- **Verificação:** `npx tsc --noEmit`, a suíte Jest completa (44 suítes, 360 testes; 19 novos do cuidador) e `npx expo export --platform web` passaram. Um revisor conferiu os critérios de aceite contra o contrato do back-end. Não testado contra a API real nem no Expo Go.
- **Commits / PR:** PR !174.

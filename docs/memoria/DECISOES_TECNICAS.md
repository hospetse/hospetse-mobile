# Decisões técnicas: Hospetse Mobile

Decisões que afetam tarefas futuras. As decisões de arquitetura do projeto inteiro ficam nas ADRs da Wiki (ADR-001 a ADR-014). Aqui ficam as decisões do mobile e como as ADRs foram aplicadas nele.

**Como registrar:** crie a próxima `DT-NN` no fim da seção certa. Quando uma decisão mudar, não apague a antiga: marque-a como **Substituída por DT-NN** e explique o motivo na nova.

Status possíveis: **Aceita**, **Provisória** (vale até uma condição conhecida), **Substituída**, **A confirmar**.

---

## Interface e estilo

### DT-01: Ícones Material Symbols desenhados com `react-native-svg`
- **Data:** 2026-10-28 · **Task:** #472 · **Status:** Aceita
- **Decisão:** os ícones são os SVG oficiais do Google Material Symbols (Outlined, peso 400, 24px), guardados como caminhos SVG em `ICON_PATHS`, no `src/components/Icon.tsx`. Eles são desenhados com `react-native-svg`, instalado por `npx expo install`.
- **Motivo:** a referência visual usa esses ícones. O `react-native-svg` é a biblioteca indicada pela documentação do Expo 58 e já vem no Expo Go.
- **Alternativas descartadas:**
  - `@expo/vector-icons`: não estava instalado, e o conjunto MaterialIcons dele é o antigo Material Icons, não o Symbols.
  - Glifos Unicode e Views: foi a primeira versão da Home e não ficava igual à referência.
- **Para adicionar um ícone:** baixe `https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/<nome>/default/24px.svg` (ou `fill1/24px.svg` para a versão preenchida) e copie o atributo `d` para `ICON_PATHS`. O `viewBox` é sempre `0 -960 960 960`.

### DT-02: Sombras da Home com `boxShadow`
- **Data:** 2026-10-29 · **Task:** #472 · **Status:** Aceita
- **Decisão:** os componentes da Home usam `boxShadow`, com strings de `theme.shadow`: `soft` (busca, chips inativos e sino), `card`, `bar` (barra inferior) e `active` (brilho laranja do item ativo).
- **Motivo:** a sombra antiga (`shadow*` laranja com 12% de opacidade) não aparecia no fundo pêssego. O React Native 0.88 e o react-native-web 0.21 aceitam `boxShadow`, e o resultado é igual no Android, no iOS e na web.
- **Escopo:** as telas de login, cadastro e código e o `Button` continuam com `shadow*` e `theme.shadow.opacity/radius/elevation`, que não foram alterados. Migrar essas telas exige uma decisão nova.

### DT-03: Regras para os valores do `theme.ts`
- **Data:** 2026-10-28, revisada em 2026-10-29 · **Status:** Aceita
- **Decisão:** valores novos são **acrescentados** ao `theme.ts`, sem mudar os que outras telas usam.
  - Arredondamento total: `radius.round` (999), vindo do PR !18. O `radius.pill` da Home foi trocado por ele no merge de 2026-10-29.
  - `radius.card` = 16, valor do PR !18 (a Home usava 14).
  - Fundo do selo de avaliação: `colors.badge`. O `colors.overlay` (0,25) ficou como estava no PR !18.
- **Motivo:** evitar dois nomes para o mesmo valor e não mudar o visual de telas de outras pessoas.

### DT-04: Medidas da Home proporcionais à tela
- **Data:** 2026-10-28 · **Task:** #472 · **Status:** Aceita
- **Decisão:**
  - A largura dos cards vem de `useWindowDimensions`: 68% da tela em "próximos de você" e 36% em "Mais populares".
  - A altura da foto é proporcional à largura: 0,56 no `PetCard` `large` e 0,95 no `small`.
  - As listas horizontais ocupam a largura toda da tela (margem negativa) e têm padding interno para a sombra dos cards não ser cortada.
- **Motivo:** ficar próximo da referência em telas de tamanhos diferentes, como pede o steering.

## Dados e navegação

### DT-05: Dados da Home fixos no código
- **Data:** 2026-10-28 · **Task:** #472 · **Status:** Substituída em parte pela DT-50 (os cards agora vêm da API; o usuário de exemplo do cabeçalho continua)
- **Decisão:**
  - Usuário de exemplo, listas `NEARBY_HOTELS` e `POPULAR_HOTELS` e as fotos (URLs do Unsplash e do pravatar) ficam no próprio `home.tsx`.
  - Os filtros são uma lista `{ label, title }`, e o filtro ativo define o título da seção "próximos de você".
  - Os cards **não mudam** com o filtro, porque só o título foi pedido.
- **Ao integrar:** troque as constantes por dados da API e use o `Skeleton` no estado de carregamento.

### DT-06: Fluxos que levam à Home
- **Data:** 2026-10-28, revisada em 2026-10-29 · **Status:** Aceita para o cadastro; a parte do login foi **Substituída por DT-13**
- **Decisão:**
  - **Login** (`index.tsx`): com os campos preenchidos, faz `router.replace('/home')` **sem chamar o Auth**. É provisório, até a integração do login.
  - **Cadastro:** a navegação depois do `register` é a do PR !18, `router.replace({ pathname: '/home', params: { nome } })`, com o primeiro nome. A Home lê o `nome` por `useLocalSearchParams` e, sem ele, usa o nome de exemplo.
  - O `replace` (em vez de `push`) evita que o voltar retorne à tela do código.
- **Histórico:** na primeira versão da #472, a tela de código só fazia `router.replace('/home')`. No merge com a `develop`, ficou a integração com o Auth do PR !18.

### DT-07: Regras herdadas do cadastro (PR !18)
- **Status:** Aceita · **Origem:** PR !18 e ADR-005, ADR-011 e ADR-013
- Os tokens ficam no SecureStore (`token-storage.ts`), nunca em AsyncStorage.
- Os dados do cadastro (inclusive a senha) ficam só em memória, no `SignupContext`, e são limpos ao concluir ou cancelar.
- O cliente do Auth é uma instância do axios com `baseURL` vinda do `EXPO_PUBLIC_AUTH_URL` e `timeout` de 15 s.
- Uma resposta 409 no `request-pin` ou no `register` limpa o cadastro e leva ao login com `aviso=email-cadastrado`.
- O atalho "Abrir Home (temporário)" na `codigo.tsx` só aparece em `__DEV__` e deve sair quando a #261 for integrada.

### DT-13: Login integrado ao Auth
- **Data:** 2026-10-30 · **Task:** #267 · **Status:** Aceita · **Substitui:** a parte do login da DT-06
- **Decisão:** o `index.tsx` chama `login()` (`POST /api/v1/auth/login`), salva os tokens com `saveTokens` e faz `router.replace('/home')`.
  - 401: modal "Login ou senha incorretos", com o texto do design.
  - 403 (cadastro não concluído): modal com o botão "Concluir cadastro", que leva a `/cadastro`.
  - 400: erro no campo de e-mail. Sem resposta: modal "Sem conexão".
- **Motivo:** o login provisório deixava entrar na Home com qualquer senha.
- **Limite conhecido:** o SecureStore não funciona na web, então o login certo só funciona no Android e no iOS.

### DT-14: Validação local dos formulários
- **Data:** 2026-10-30 · **Task:** #267 · **Status:** Aceita
- **Decisão:**
  - O cadastro é uma tela única (nome, e-mail, senha, confirmação e termos), e não três telas separadas.
  - `validateSignup` e `validateLogin` (em `src/utils/`) devolvem um erro por campo. A tela mostra todos juntos, com o `FieldError` embaixo de cada campo, e leva o foco ao primeiro campo com erro.
  - Os limites espelham o Auth (nome e e-mail até 255 caracteres, formato do e-mail). A política da senha é a do app (`isStrongPassword`), porque o Auth ainda não tem uma (#252).
  - A confirmação da senha fica só na tela e não vai para o `SignupContext` nem para a API.
  - Erros do servidor e da conexão aparecem no `ErrorModal`; erros de formato, nunca em modal.
- **Motivo:** critérios de aceite da TSK-09 (#267) e decisão da desenvolvedora pela tela única.

## Configuração

### DT-08: `tsconfig.json`
- **Data:** 2026-10-28, revisada em 2026-10-29 · **Status:** Aceita
- **Decisão:** estende `expo/tsconfig.base` com `strict`, `types: ["jest"]` (vindo do PR !18), `include` explícito (`**/*.ts`, `**/*.tsx`) e alias `@/*` para `./src/*`.
- **Motivo:** no TypeScript 6, `baseUrl` está deprecado e é desnecessário com `moduleResolution: bundler`, por isso o alias funciona sem ele.
- **Observação:** o alias ainda não é usado. Todos os imports são relativos.

## Processo

### DT-09: Git e Pull Requests (ADR-014)
- **Data:** 2026-10-28 · **Status:** Aceita · **Regras completas:** `.kiro/steering/git-workflow.md`
- **Branch:** `feature/<id>-<titulo-em-kebab-case>`, criada a partir da `develop`.
- **Commit:** `<tipo>: <descrição> (#id, AB#id)`, sem coautor.
- **PR:** destino `develop`, revisor que não seja o autor e task vinculada.
  - O título é o do commit principal, **sem** `(#id, AB#id)`, como nos PRs do back-end.
  - A descrição segue o modelo do time: abre com a task e o PBI e tem as seções "O que muda", "Como testar" e "Pendências", acrescentando outras quando for preciso.
- **Conflitos com a `develop`:** traga a `develop` para a branch com `git merge --no-ff`, resolva e faça um commit `chore:`.
- **Lock:** quando o `package-lock.json` tiver conflito, use o lock da `develop` e rode `npm install` para gerar de novo.

### DT-10: Memória persistente do projeto
- **Data:** 2026-10-29 · **Task:** #503 · **Status:** Aceita (versionar no repositório foi aprovado pelo time)
- **Decisão:** a memória do projeto são arquivos Markdown versionados em `docs/memoria/`.
  - O steering `memoria-projeto.md` (sempre incluído) manda ler o `CONTEXTO.md` e o `PROXIMOS_PASSOS.md` antes de cada tarefa e define quando atualizar os registros. Ele não embute o conteúdo dos arquivos, para não gastar contexto em toda mensagem.
  - O `AGENTS.md` ganhou uma seção curta que inclui esse steering (`#[[file:...]]`). Motivo: com o workspace aberto em `HOSPETSE`, só o `hospetse-mobile/AGENTS.md` entrou como regra, e os steerings de `hospetse-mobile/.kiro/steering/` não foram carregados.
  - O steering `retomar-contexto.md` (manual) vira o atalho `/retomar-contexto` quando `hospetse-mobile` é a raiz do workspace.
- **Motivo:** arquivos no repositório viajam com o git, a equipe também consegue ler e funcionam com qualquer ferramenta.
  - A **Memória nativa do Kiro** é opcional e complementar: fica desligada por padrão, guarda tudo localmente para um só usuário e não é compartilhada com o time.
- **Alternativa avaliada:** o **ai-memory** (akitaonrails/ai-memory) **não foi instalado**. Ele exige um servidor local, grava os prompts e as chamadas de ferramenta e tem suporte documentado para o Kiro **CLI**, não para o Kiro IDE.
- **A confirmar:** o steering `hospetse-architecture.md` diz "Não crie pastas fora do diretório `src/`", e `docs/` está fora. Ficou entendido que a regra vale para código. Falta a desenvolvedora confirmar e, se for o caso, ajustar o texto do steering.

## Busca e filtros

### DT-11: A busca é um modal por cima da Home
- **Data:** 2026-10-30 · **Task:** #477 · **Status:** Aceita
- **Decisão:** a busca é o componente `SearchModal` (um `Modal` do React Native, transparente), aberto pela Home, e não uma rota.
  - O campo de busca da Home e a aba Buscar abrem o modal. A aba ativa continua sendo a Home, como no print.
  - O campo da Home virou só um atalho: um `TouchableOpacity` em volta do `SearchBar`, com `pointerEvents: 'none'`. Ele mostra sempre o texto de exemplo (veja a DT-12).
  - Tocar fora do cartão ou no botão voltar do Android fecha o modal.
  - O fundo fica escurecido (`colors.backdrop`) em vez de desfocado como no print. O desfoque exigiria `expo-blur`, e nenhuma dependência é instalada sem autorização.
- **Motivo:** nos prints, a busca aparece por cima da Home, com a barra inferior visível.
- **Alternativa descartada:** uma rota `/buscar` com `presentation: 'transparentModal'`. Daria mais trabalho para manter os filtros entre a Home e a busca.

### DT-12: Regras de estado e de interação da busca
- **Data:** 2026-10-30 · **Task:** #477 · **Status:** Aceita, com dados Provisórios
- **Estado:**
  - Os filtros (`SearchFilters`: cidade, check-in, check-out, serviço e pet) ficam no formulário do modal, em `useState`, e só são enviados ao tocar em "Buscar". Fechar sem buscar descarta tudo.
  - **A cada abertura, a busca começa vazia** (`EMPTY_FILTERS`). O formulário só é montado com o modal aberto.
  - ~~A Home guarda a última busca feita em `lastSearch`, para a tela de resultados (#480).~~ **Revisado em 2026-11-01 (DT-15):** a Home não guarda mais a busca. "Buscar" leva a `/resultados` com os filtros nos parâmetros da rota. O campo de busca da Home não mostra a cidade.
- **Revisão de 2026-10-30:** na primeira versão, o modal reabria com os últimos filtros e o campo da Home mostrava a cidade. A desenvolvedora pediu que a busca reabrisse vazia.
  - O card da #477 pede "filtros mantidos ao voltar dos resultados". Esse caso vai ser tratado na #480: ao voltar dos resultados, abrir a busca com o `lastSearch`.
- **Seções:**
  - Só uma fica aberta por vez, e a primeira a abrir é "Onde?".
  - A seta laranja aparece só nas seções abaixo da aberta, como no protótipo.
  - Escolher uma opção não abre a próxima seção, porque os prints mostram a escolha com a seção ainda aberta.
- **Calendário:**
  - Mostra o mês real, com dias passados desabilitados e setas para trocar de mês. O print começa outubro num domingo, mas o calendário real foi mantido.
  - O primeiro toque marca o check-in e o segundo, depois dele, o check-out. Tocar antes do check-in, ou com o período completo, recomeça a escolha (`selectRangeDay` em `utils/calendar.ts`).
- **Serviço:** um por vez, com os nomes do print: "Pet Hotel", "Pet Walker" e "Pet Sitter". Os chips da Home usam hífen e não estão ligados à busca.
- **Pet:** opcional, e tocar de novo desmarca. Sem pets, a seção mostra um texto, até existirem a tela 08I e os campos de porte e raça.
- **Provisório:** as sugestões de cidade estão fixas no `SearchModal` e os pets de exemplo estão em `PETS`, na Home. Vão ser trocados pela API (#476) e pela lista de pets (#371).

## Resultados e detalhe do Host

### DT-15: A busca vai para os resultados pelos parâmetros da rota
- **Data:** 2026-11-01 · **Task:** #480 · **Status:** Aceita
- **Decisão:** "Buscar", no `SearchModal`, faz `router.push('/resultados')` com `city`, `checkIn` e `checkOut` (`2026-12-18`), `service` e `petId`, sem os campos vazios (`utils/searchParams.ts`). São só valores leves, como pede o steering (seção 6).
  - Nos resultados, o campo e a aba Buscar abrem o modal de novo, e a nova busca troca os parâmetros da mesma tela (`router.setParams`).
  - O título segue o serviço da busca: "1 Pet-Sitter encontrado", "2 Pet-Hotéis encontrados". Sem serviço ou com vários, "N resultados encontrados".
  - Abrir um resultado leva a `/host/[id]` com as datas da busca, para a seção "Disponibilidade".
- **Motivo:** na conferência, "Buscar" só fechava o modal, e o título não mudava com o serviço escolhido.

### DT-16: Filtros dos resultados em tela cheia, feitos na #480
- **Data:** 2026-11-01 · **Task:** #480 (o item "faixa de preço" é da #477) · **Status:** Aceita, com dados Provisórios
- **Decisão:** `FiltersModal` em tela cheia, aberto pelo botão `tune` dos resultados ou por "Ajustar filtros" no estado vazio.
  - Tipo de serviço (um ou mais), porte (um ou mais), preço máximo e comodidades.
  - "Aplicar Filtros" troca a lista. Fechar sem aplicar descarta as mudanças. "Limpar filtros" desmarca tudo, inclusive o serviço que veio da busca.
  - Os filtros valem enquanto a tela de resultados estiver aberta. Uma busca nova recomeça os filtros a partir do serviço dela.
  - **Regras** (`matchesSearch`, em `services/hosts.ts`):
    - Serviço: o Host oferece **algum** dos escolhidos.
    - Porte: o Host aceita **todos** os escolhidos, porque o Tutor pode levar pets de portes diferentes.
    - Preço: o preço do Host é até o máximo escolhido. R$ 400+ significa sem limite.
    - Comodidades: o Host tem **todas** as escolhidas.
    - Cidade: compara sem acento e sem o estado ("Maringá, PR" acha "Maringá").
- **Barra de preço:** `PriceSlider` feita com Views e o sistema de toque do React Native, sem instalar biblioteca. Para o leitor de tela, é `adjustable`, com as ações de aumentar e diminuir.
- **A confirmar:** as regras de porte e de comodidades precisam bater com a rota da #476, quando ela existir.

### DT-17: Dados de exemplo no formato da API, separados do que a API não tem
- **Data:** 2026-11-01 · **Task:** #480 · **Status:** Provisória (até a #476 e a integração da #479)
- **Decisão:** `services/hosts.ts` tem 6 Hosts de exemplo (Maringá, Londrina e Sarandi), com `searchHosts` e `getHostPage`, que são assíncronas como uma chamada real.
  - O detalhe usa o tipo `HostDetails`, igual ao `GET /api/v1/hosts/{id}`.
  - Comodidades, requisitos e rotina ficam em `HostExtras`, porque **a API não tem esses campos**. Precisam ser pedidos ao back-end.
  - O endereço mostra só bairro e cidade, porque a API não manda rua, número nem CEP (LGPD).
  - Os cards da Home abrem o primeiro Host de exemplo.
- **Conflito conhecido:** o critério da #480 pede "sem resultado fictício". Os dados de exemplo valem só até a #476.
- **Para integrar:** trocar o corpo de `searchHosts` e `getHostPage` pelas chamadas ao back-end, com o token do usuário. Não é preciso mudar as telas.

### DT-18: Falha ao salvar os tokens não é falta de conexão
- **Data:** 2026-11-01 · **Task:** #480 (correção no login e no cadastro, da #267) · **Status:** Aceita
- **Decisão:** `isRequestError` (em `services/auth.ts`) separa erro da chamada HTTP de erro de outra etapa, como o SecureStore.
  - No login: "Não foi possível entrar" em vez de "Sem conexão".
  - Na tela do código: a conta já foi criada, então limpa o cadastro e vai ao login com `aviso=conta-criada`.
- **Motivo:** na web, o SecureStore falha, e o app dizia "Sem conexão" mesmo com o servidor respondendo.
- **Limite:** na web, o login continua mostrando "Sem conexão" de verdade, porque o navegador bloqueia a resposta do Auth (CORS). O time de back-end vai tratar isso.

## Integração com o back-end

### DT-19: Cliente do back-end com renovação do token em fila única
- **Data:** 2026-11-01 · **Task:** #518 · **Status:** Aceita
- **Decisão:** `backendApi` (axios, em `services/api.ts`) com `baseURL` vinda de `EXPO_PUBLIC_API_URL`.
  - Toda chamada leva `Authorization: Bearer <accessToken>`, lido do SecureStore.
  - Um 401 do back-end renova o token pelo `POST /api/v1/auth/refresh`, salva os tokens novos e repete a chamada **uma vez**.
  - **Fila única:** a variável `refreshing` guarda a renovação em andamento, e as outras chamadas esperam por ela. O refresh token vale uma vez só, e usá-lo duas vezes derruba todas as sessões da conta (regra da Wiki do back-end).
  - Refresh recusado (400 ou 401) ou sem refresh token: apaga os tokens e leva ao login com `aviso=sessao-expirada`. Falha de rede no refresh não encerra a sessão.
- **Motivo:** o access token vence em 15 minutos.
- **Limite:** na web não há SecureStore, então não há token. A busca e o detalhe levam ao login. Para testar, use o Expo Go.

### DT-20: Busca e detalhe com dados reais; filtros que a API não aceita ficam sem efeito
- **Data:** 2026-11-01 · **Task:** #518 · **Status:** Aceita (filtros Provisórios)
- **Decisão:** `searchHosts` chama `GET /api/v1/hosts/search` e `getHostPage` chama `GET /api/v1/hosts/{id}`. Saíram os 6 Hosts de exemplo (substitui a DT-17 nesses dois pontos).
  - A cidade vai sem o estado ("Maringá, PR" vira "Maringá"), porque a API compara a cidade inteira.
  - As datas vão como `startDate` e `endDate`, sempre as duas juntas.
  - O preço máximo vai como `maxPrice`.
  - O pet vai como `petId` só se o id for um UUID (os pets de exemplo ficam de fora).
  - O porte vai como `size` só com **um** porte marcado, porque a API aceita um só.
  - `pageSize` é 50, sem paginação na tela por enquanto. O título usa o `total` da API.
  - **Sem efeito por enquanto (decisão da desenvolvedora):** tipo de serviço, comodidades e vários portes continuam na tela, mas não vão para a busca. O back-end vai acrescentar esses filtros depois.
  - Comodidades, requisitos e rotina do detalhe continuam de exemplo (`HostExtras`), porque a API não tem esses campos.
  - Card sem foto (`pictureUrl: null`) mostra um fundo neutro.
- **Erros da busca:** sem rede, 400 (filtro recusado, como data no passado) e outros, todos com "Tentar de novo".
## Detalhe do Host
### DT-21: Rotina em modal que sobe por baixo, com etapas de exemplo
- **Data:** 2026-11-01 · **Task:** #519 · **Status:** Aceita (dados Provisórios)
- **Decisão:** o "Ler mais" da Rotina abre o `RoutineModal` (`Modal` do React Native, `transparent` e `animationType="slide"`). Ele fecha pelo botão "Fechar", pelo toque no fundo escuro e pelo voltar do Android (`onRequestClose`). Antes, o "Ler mais" só mostrava o resto da lista.
  - O detalhe continua mostrando o resumo (`routine`, até 4 itens). O modal usa `routineSteps`, com período (manhã, tarde ou noite), horário, título e descrição.
  - Cada etapa é lida inteira pelo leitor de tela, num só `accessibilityLabel`.
  - `routineSteps` e o texto da garantia são de exemplo, porque a API não tem esses campos. O texto da garantia precisa ser confirmado com a PO.
- **Motivo:** seguir o protótipo e a task, sem biblioteca de bottom sheet (o `Modal` já vem no React Native e funciona no Expo Go).
## Chat
### DT-22: Chat com o Host como rota, com conversa de exemplo e sem contato direto
- **Data:** 2026-11-01 · **Task:** #520 · **Status:** Aceita (dados Provisórios)
- **Decisão:** o chat é a rota `/chat/[id]`, com o id do Host, aberta pelo "Tire suas dúvidas" do detalhe.
  - Recebe o mesmo contexto da busca que o detalhe: `checkIn`, `checkOut` e `petId`. Para isso, os resultados passaram a mandar o `petId` ao detalhe.
  - Busca o Host pelo `getHostPage` (nome, foto e preço), seguindo a regra de passar só o id pela rota.
  - A faixa "Interesse em reservar" mostra as datas, o total (diária mais barata vezes as noites) e o pet. Sem datas, mostra o preço da diária. "Ver detalhes" volta ao detalhe.
  - A conversa começa com `SAMPLE_CHAT` (`constants/sampleChat.ts`). Enviar uma mensagem ou tocar numa sugestão só acrescenta a mensagem do Tutor no fim da tela, sem resposta.
  - O status "Online" do Host é de exemplo. "Mais opções", anexo e microfone ainda não têm ação.
  - **Sem botão de ligar** e sem telefone ou e-mail do Host (decisão de 25/10/2026, confirmada pela desenvolvedora em 2026-11-01).
  - Teclado: a primeira versão usava o `KeyboardAvoidingView`, mas no iPhone da desenvolvedora o teclado continuou cobrindo as mensagens. **Substituída** por um cálculo na própria tela:
    - A parte coberta pelo teclado (altura da tela, medida no `onLayout`, menos o `screenY` do topo do teclado) vira `paddingBottom` da tela. Se a tela já encolher sozinha, a conta dá 0 e a margem não dobra.
    - iOS: eventos `keyboardWillShow` e `keyboardWillHide`, com a animação do teclado (`Keyboard.scheduleLayoutAnimation`).
    - Android: eventos `keyboardDidShow` e `keyboardDidHide`. No Expo Go em tela cheia (edge-to-edge), a tela **não** encolhe sozinha, e o teclado cobria o campo e as mensagens.
    - A lista rola até o fim quando muda de tamanho (`onLayout`) e quando chega mensagem nova. Com o teclado aberto, o campo perde a margem da área segura. Arrastar a conversa para baixo fecha o teclado (`keyboardDismissMode="interactive"`).
- **Motivo:** as rotas de conversa (#209, #219 e #220) ainda não existem.
## Solicitação de hospedagem
### DT-23: Confirmação, sucesso e erros da reserva numa rota só
- **Data:** 2026-11-01 · **Task:** #495 · **Status:** Aceita (partes Provisórias)
- **Decisão:** a rota `/reserva/[id]` (id do Host, com `checkIn`, `checkOut` e `petId` da busca) mostra a confirmação e, depois do envio, a tela de sucesso no lugar dela. Assim a resposta da API não precisa ir por parâmetro de rota.
  - Dados reais: Host pelo `GET /api/v1/hosts/{id}`, pets pelo `GET /api/v1/me/pets` (#369) e envio pelo `POST /api/v1/reservations` (#494) com o serviço mais barato do Host.
  - **Toque duplo:** um `ref` trava o envio na hora e o botão fica em carregamento. A `Idempotency-Key` fica guardada enquanto o pet e as datas não mudam: nova tentativa repete a mesma chave e o back-end devolve a mesma solicitação. Trocar o pet ou as datas gera chave nova.
  - **Erros do back-end:** `PERIOD_UNAVAILABLE` e `NO_CAPACITY` abrem "Data indisponível"; `PROFILE_INCOMPLETE` abre "Cadastro Incompleto"; `PET_ALREADY_BOOKED` e `VALIDATION_ERROR` de `petId`, `startDate` ou `endDate` aparecem embaixo do campo; o resto, e a falta de rede, abre "Algo deu errado". A validação local (`validateReservation`) repete as regras do back-end antes do envio.
  - **Provisório (decisões da desenvolvedora):** os serviços adicionais ficam na tela, mas não somam no total nem vão na solicitação, porque a API não tem esse campo. "Adicionar Pet" e "Ver minhas reservas" estão sem ação (o cadastro de pet e a tela de Reservas não existem). "Completar Cadastro" só fecha o aviso (a conclusão do perfil não existe). Os horários "A partir das 14:00" e "Até às 12:00" são de exemplo.
  - Os pets da API não têm foto: o `PetOption` passou a aceitar `imageUri: null` e mostra a patinha.
  - "Voltar para Início" usa `router.dismissTo('/home')`.

## Sessão e perfil

### DT-24: Tokens em memória no Web e perfil carregado após cadastro
- **Data:** 2026-11-02 · **Task:** #269 · **Status:** Aceita
- **Decisão:** Android e iOS continuam usando `expo-secure-store` para os tokens. Na Web, `token-storage.web.ts` mantém access token e refresh token apenas em memória, sem `localStorage`, `sessionStorage` ou IndexedDB; atualizar a página encerra a sessão. Após o `register`, a tela do PIN consulta `GET /api/v1/me`, guarda o retorno em `SessionContext` e só então apresenta a confirmação antes de levar à Home.
- **Motivo:** permite visualizar e testar o fluxo no navegador sem persistir segredo em armazenamento acessível por JavaScript. O perfil e permissões vêm do back-end, não do JWT.
- **Limite:** a sessão Web não sobrevive ao reload. Persistência Web exige uma decisão futura para refresh via cookie HttpOnly e proteção CSRF.

### DT-25: Logout só local, sem rota no Auth
- **Data:** 2026-11-04 · **Task:** #300 · **Status:** Aceita
- **Decisão:** `logout()` no `SessionContext` apaga os tokens (SecureStore no Android e iOS, memória na Web) e limpa o usuário em memória. A Home e os resultados mostram "Sair" no `UserHeader`, que leva ao login com `router.replace('/')`. O `logout()` nunca lança erro: se o armazenamento falhar, o usuário em memória é limpo mesmo assim.
- **Sessão expirada:** continua no `api.ts` (DT-19). Quando o login recebe `aviso=sessao-expirada`, limpa o usuário em memória.
- **Motivo:** a #297 (logout com revogação do refresh token no Auth) foi removida em 2026-10-29, e o Auth não tem rota de logout. Registrado em comentário na #300.
- **Risco aceito:** depois do logout, o refresh token continua válido no servidor até expirar (30 dias).
## Avisos da solicitação
### DT-24: Avisos de pet não permitido e data indisponível seguindo o protótipo
- **Data:** 2026-11-01 · **Task:** #489 · **Status:** Em validação visual
- **Decisão:** o `ErrorModal` usa o mesmo padrão visual dos avisos do protótipo: fundo escurecido com blur, card branco centralizado com largura limitada, sombra, ícone Material Symbols `pet_supplies`, título, mensagem e botão laranja.
  - O ícone substitui a imagem `assets/pets.png` nesse componente. O path oficial veio do Material Symbols Outlined.
  - `VALIDATION_ERROR` com `petId` abre "Pet não permitido" em modal, com "Infelizmente o Host não aceita esse tipo de pet.". `PERIOD_UNAVAILABLE` e `NO_CAPACITY` continuam abrindo "Data indisponível".
  - `PET_ALREADY_BOOKED` continua como erro abaixo dos pets, porque significa conflito do pet no período, não incompatibilidade com o Host.
- **Dependência:** `expo-blur` instalado na versão compatível com o Expo SDK 58. Documentação consultada: [Expo BlurView](https://docs.expo.dev/versions/v58.0.0/sdk/blur-view/).
## Fluxo do prestador
### DT-26: Lista de solicitações pendentes do Host adaptada da lista do Tutor
- **Data:** 2026-11-02 · **Task:** #486 · **Status:** Em validação
- **Decisão:** a aba "Reservas" abre a rota `/reservas`, que consulta `GET /api/v1/me/host/reservations` com `status=requested`, `page=1` e `pageSize=20`.
  - A tela usa o visual da lista de reservas do Tutor, adaptado ao Host: título "Solicitações pendentes", total aguardando resposta e cards com status, Tutor, pet, período, valor e observações.
  - O card mostra porte/raça quando existirem, sem exibir telefone, e-mail ou outros dados do Tutor que a API não fornece.
  - Há carregamento, estado vazio, erro com retry e atualização por gesto de puxar a lista.
  - Aceitar e recusar ficam fora da #486. A task apenas permite tocar no card para a futura tela de detalhe/decisão do PBI #042.
  - Usuários que não são Host recebem uma mensagem de acesso não habilitado quando a API responde 403.
- **Motivo:** iniciar o fluxo do prestador pela fila de solicitações, cuja rota e dependência #485 já estão prontas, sem presumir as ações transacionais da #491.
### DT-27: Área segura e data da solicitação no fuso local
- **Data:** 2026-11-02 · **Task:** #486 · **Status:** Em validação
- **Decisão:** a tela `/reservas` usa `SafeAreaView` do `react-native-safe-area-context`, compatível com iOS e Android. O timestamp `createdAt`, enviado em UTC, passa por `new Date()` antes de virar texto, para o dia seguir o fuso local do aparelho. Não se deve cortar os primeiros 10 caracteres do timestamp.
## Decisão do Host
### DT-28: Aceite e recusa de solicitação em detalhe próprio
- **Data:** 2026-11-02 · **Task:** #492 · **Status:** Em validação
- **Decisão:** tocar um card da fila `/reservas` abre `/reserva-host/[id]`. A nova tela busca a solicitação na página pendente do Host, usando apenas o id leve na rota; não foi inventado um GET individual que o back-end ainda não possui.
  - O Host confirma o aceite ou a recusa em modal próprio. A recusa exige motivo aparado, entre 1 e 500 caracteres.
  - Aceite: `POST /api/v1/me/host/reservations/:id/accept`. Recusa: `POST /api/v1/me/host/reservations/:id/reject` com `{ reason }`.
  - Em sucesso, a tela volta para `/reservas`, que consulta a fila novamente. Conflitos e indisponibilidade são exibidos com mensagem compreensível.
  - Os dados médicos e comportamentais do pet aparecem no detalhe quando a API os retornar.
- **Motivo:** completar o fluxo iniciado pela #486, sem misturar as ações transacionais com a lista nem criar uma rota de detalhe inexistente no back-end.
## Agenda do Host
### DT-29: Agenda mensal do Host com bloqueio e desbloqueio
- **Data:** 2026-11-02 · **Task:** #483 · **Status:** Em validação
- **Decisão:** a aba Reservas mantém a fila de solicitações e ganha a entrada "Gerenciar disponibilidade", que abre `/agenda-host`.
  - A tela consulta `GET /api/v1/me/host/agenda` para o mês visível e mostra os estados `free`, `blocked` e `occupied`, além da capacidade do Host e uma legenda.
  - Dia livre inicia a seleção de intervalo; ao completar o período, a tela pede um motivo opcional e chama `POST /api/v1/me/host/agenda/blocks`.
  - Dia bloqueado abre confirmação e chama `DELETE /api/v1/me/host/agenda/blocks/{id}`. Dia ocupado não pode ser bloqueado e mostra aviso.
  - O calendário foi criado especificamente para a agenda porque o `Calendar` existente seleciona datas da busca e não possui estados de agenda.
- **Motivo:** seguir o contrato da #482 sem biblioteca externa, mantendo a estética da fila do Host e deixando as ações de aceitar/recusar separadas.
### DT-31: Pets reais compartilhados pelo contexto do Tutor
- **Data:** 2026-11-11 · **Task:** #371 · **Status:** Aceita
- **Decisão:** a lista de pets do Tutor fica em `PetsContext`, carregado pelo `GET /api/v1/me/pets` após a sessão existir. A Home, os resultados, o chat e a reserva consomem os pets reais; a rota `/pets` lista os pets e `/pets/cadastro` cria um pet pelo `POST /api/v1/me/pets`.
- **Limites:** fotos de pets ainda não existem no contrato do backend.

### DT-32: Perfil estático integrado à lista de pets
- **Data:** 2026-11-14 · **PR:** #86 · **Status:** Provisória
- **Decisão:** a rota `/perfil` usa o `PetsContext`. O card “Meus Pets” abre `/pets`, o estado vazio da busca abre `/pets/cadastro`, e o Perfil passa pets reais ao `SearchModal` em vez de pets de exemplo.
- **Limites:** os menus de conta e a rota de reservas do Tutor continuam fora do escopo disponível.

### DT-33: Gerenciamento de pets no card e exclusão lógica
- **Data:** 2026-11-14 · **Task:** #371 · **Status:** Aceita
- **Decisão:** os cards da lista exibem ações de editar e excluir. Editar reutiliza `/pets/cadastro?id=<petId>` e excluir pede confirmação no app. O backend atualiza pets ativos com `PUT /api/v1/me/pets/:id` e desativa pets com `DELETE /api/v1/me/pets/:id`.
- **Motivo:** manter o histórico das reservas; a exclusão remove o pet apenas da lista de ativos.

### DT-34: Contratações do Tutor com contrato simulado
- **Data:** 2026-11-14 · **Task:** #534 · **Status:** Provisória
- **Decisão:** a rota `/minhas-contratacoes` começa com dados simulados no formato previsto para a futura API. A tela já define estados de carregamento, vazio, erro, status e ações por contratação.
- **Limite:** pagamento, acompanhamento, chat a partir da contratação e a listagem real dependem das tasks de backend HSP-PBI-046-TSK-01 e relacionadas.

### DT-35: Acompanhamento provisório do serviço
- **Data:** 2026-11-14 · **Task:** #543 · **Status:** Provisória
- **Decisão:** a rota `/acompanhamento/[id]` usa uma timeline simulada com estados concluído, atual e futuro. O carregamento é repetido a cada 30 segundos para preparar a futura atualização periódica do backend.
- **Limite:** a fonte ainda é simulada; pagamento, eventos reais e atualização via API dependem da TSK-01 do backend, que não será alterada nesta tarefa.

### DT-36: Solicitação de visita e passeio com contrato simulado
- **Data:** 2026-11-16 · **Task:** #565 · **Status:** Provisória
- **Decisão:** a tela `/solicitar-servico/[id]` usa o `providerType` (`pet_sitter` ou `pet_walker`) retornado pelo prestador para definir visita ou passeio; o filtro da busca não decide o fluxo. O Tutor pode escolher um dia e os horários passados do dia atual não aparecem. A tela usa o Host e os pets atuais, permite informar endereço, instruções de acesso quando o Tutor está ausente e medicamentos somente quando o serviço simulado oferece esse cuidado. O resumo mostra o preço antes da confirmação.
- **Persistência provisória:** `serviceRequests.ts` cria uma solicitação em memória com status `requested` e a insere em `/minhas-contratacoes` durante a sessão. A estrutura de mapeamento de erros segue o padrão de `reservations.ts`, com códigos provisórios até a #564.
- **Limite:** não há chamada ao backend. O detalhe de cuidadores e os dados reais de preço, duração, disponibilidade, endereço e erros dependem das tasks #564 e #583.

### DT-37: Conversa simulada vinculada à contratação
- **Data:** 2026-11-16 · **Task:** #549 · **Status:** Provisória
- **Decisão:** a rota existente `/chat/[id]` recebe também `conversationId` quando é aberta a partir de uma contratação. O Tutor e o Host usam a mesma chave e recebem o mesmo histórico simulado. O `role` da rota define quem envia a nova mensagem (`tutor` ou `host`).
- **Entradas:** Minhas contratações abre o chat com o `hostId` e o id da contratação. A fila de solicitações do Host abre o chat com `conversationId` e um contexto de Host simulado.
- **Limite:** o histórico e o envio continuam em memória até a API de conversas ser publicada pela task backend HSP-PBI-055-TSK-02.

### DT-38: Transporte simulado de mensagens por contratação
- **Data:** 2026-11-16 · **Task:** #552 · **Status:** Provisória
- **Decisão:** cada `conversationId` mantém uma lista de mensagens e listeners em memória. Abrir a conversa registra o participante; enviar uma mensagem a entrega aos listeners de Tutor e Host da mesma contratação. Fechar a tela remove o listener.
- **Estados:** contratações concluídas ou canceladas bloqueiam o envio e exibem aviso. Contratações abertas aceitam texto.
- **Limite:** a implementação simula o WebSocket. Autenticação JWT, persistência, entrega real e reconexão dependem da TSK-01 do backend.

### DT-39: Pagamento com token de sandbox
- **Data:** 2026-11-16 · **Task:** #531 · **Status:** Provisória
- **Decisão:** `/pagamento/[id]` carrega a contratação em `awaiting_payment`, valida os campos localmente, tokeniza o cartão somente em memória e simula aprovação ou recusa. O cartão terminado em `0002` representa recusa no sandbox; os demais cartões de teste válidos podem aprovar.
- **Segurança:** o número completo e o CVV não entram no objeto da contratação nem são persistidos. O comprovante guarda apenas o identificador, o valor e os quatro últimos dígitos.
- **Limite:** a tokenização e o pagamento reais dependem da TSK-01 do backend e do SDK sandbox definido pelo projeto. Nenhum backend foi alterado.

### DT-40: Lista de notificações ligada ao contrato do backend
- **Data:** 2026-11-29 · **Task:** #556 · **Status:** Provisória
- **Decisão:** a rota `/notificacoes` consulta `GET /api/v1/me/notifications` com o usuário identificado pelo JWT. A tela exibe estados de carregamento, vazio e erro, ordena os itens por `createdAt` e mostra textos locais para cada tipo de evento.
- **Navegação:** o papel da tela é recebido pela entrada do usuário (`tutor` na Home, Resultados e Perfil; `host` no painel do Anfitrião). Referências de `contract` levam à lista correspondente, referências de `conversation` levam ao chat com o `role` correto; no fluxo simulado do Tutor, o `hostId` é resolvido pela contratação antes de montar a rota. Referências de `provider_validation` levam ao Perfil do Tutor ou ao painel do Anfitrião. Notificações sem referência continuam visíveis, mas não são clicáveis.
- **Limite:** a lista de contratações e o histórico do chat ainda usam as implementações provisórias das DT-34 e DT-37. A marcação como lida e o push ficam fora da Sprint 9. Nenhum backend foi alterado.


### DT-42: Check-out do Host pela API real, com simulação só em desenvolvimento
- **Data:** 2026-11-29 · **Task:** #546 · **Status:** Provisória
- **Decisão:** o check-out usa a API real por padrão: `GET /api/v1/me/host/reservations?status=checked_in` para listar e `PATCH /api/v1/reservations/{id}/check-out` para concluir (#545). Os dados de exemplo só entram com `EXPO_PUBLIC_USE_SAMPLE_STAYS=true` no `.env.local` (documentado no `.env.example`). A lógica fica em `src/services/hostReservations.ts`, e a constante `USE_SAMPLE_STAYS` lê essa variável.
- **Tela:** o check-out fica em `/hospedagem-ativa`, ligada ao card "Hospedagem ativa" do painel do Anfitrião. A tela de Solicitações (`/reservas`) não mostra hospedagens em andamento.
- **Testes:** `__tests__/host-check-out-service-test.ts` confere URL, método, parâmetro `status` e as respostas 409, 404 e falha de rede contra o `backendApi` mockado.
- **Limite:** os textos de erro são provisórios, porque o design não foi entregue.

### DT-41: Completar perfil com os campos ausentes provisórios
- **Data:** 2026-11-30 · **Task:** #293 · **Status:** Provisória
- **Decisão:** `/perfil/editar` é o fluxo de completar perfil e só aparece para usuários com `profile.status === 'incomplete'`. O formulário envia o objeto completo exigido por `PUT /api/v1/me/tutor-profile`, valida CPF, maioridade, telefone, contato de emergência e endereço localmente, trata erros por campo e recarrega o `GET /api/v1/me` depois do `204`.
- **Campos:** nome e e-mail são somente leitura; CPF, data de nascimento, telefone, contato de emergência e endereço são preenchidos no completar perfil. Perfis completos não veem a entrada de edição; a edição fica para a Sprint 10 junto da rota de leitura detalhada.
- **Teclado:** a tela usa `KeyboardAvoidingView` e `ScrollView` com `keyboardShouldPersistTaps="handled"`, usando `padding` no iOS e `height` no Android.
- **Limite:** o `GET /me` atual não devolve os campos completos do perfil; por isso o completar perfil começa com os campos ausentes vazios. A edição parcial de perfis completos depende de uma rota de leitura futura. Nenhum backend foi alterado.

### DT-44: Check-in do Host na tela de hospedagens ativas
- **Data:** 2026-11-29 · **Task:** #537 · **Status:** Provisória
- **Decisão:** a tela `/hospedagem-ativa` mostra duas listas: `Aguardando check-in` (`GET ...?status=accepted`) e `Em andamento` (`GET ...?status=checked_in`). O botão de check-in (`PATCH /api/v1/reservations/{id}/check-in`, #536) aparece só quando a data de início chegou (`canCheckInOn`, em `src/utils/hostStays.ts`). Telefone e endereço do Tutor aparecem só depois do check-in, porque o back-end só os envia nesse caso.
- **Rotina:** depois do check-in, a hospedagem em andamento ganha o botão `Registrar rotina`, que abre `/rotina/[id]` (#539, `POST /api/v1/reservations/{id}/activities`). Atividades, alimentação e comportamento são obrigatórios; passeio e banho, opcionais; a medicação aparece só quando a solicitação informou medicamentos, com horário HH:MM de hoje. A tela recebe só o id, o nome do pet e um sinal de medicação.
- **Limite:** os textos de erro do check-in e da rotina são provisórios, até o design.

### DT-43: Erro de pets com perfil incompleto volta ao Perfil
- **Data:** 2026-11-30 · **Task:** Bug #605 · **Status:** Aceita
- **Decisão:** respostas 403 com `code: PROFILE_INCOMPLETE` ao carregar a lista ou cadastrar um pet exibem somente o botão "Voltar para o perfil", que usa `router.dismissTo('/perfil')`. A checagem fica em `src/utils/isProfileIncompleteError.ts`, usada por `pets.tsx` e `pets/cadastro.tsx`. O item "Completar perfil" aparece como o primeiro card da seção de conta.
- **Motivo:** tentar novamente repete a chamada bloqueada e prendia o Tutor em um loop entre a tela de pets e o erro. Checar o código evita mandar ao perfil quem recebe 403 por outro motivo, como `ACCOUNT_RESTRICTED` (conta bloqueada ou suspensa), que mantém o comportamento anterior.
- **Limite:** o código vem do contrato do backend (`pet-policy.js`, `openapi.yaml`). Nenhum backend foi alterado.

### DT-44: Acesso ao Painel do Anfitrião pelo status da API
- **Data:** 2026-11-30 · **Branch:** `bugfix/painel-de-anfitriao`
- **Decisão:** o painel só abre com `validationStatus: approved` confirmado em `GET /api/v1/me/host`. O Perfil usa o mesmo contrato para convidar, retomar o rascunho ou acompanhar a análise. O saldo vem do campo `available` de `GET /api/v1/me/provider/balance`.
- **Limite:** aprovação do cadastro e visibilidade nas buscas têm critérios distintos no backend. O painel apresenta apenas a aprovação e o saldo retornados pelas rotas atuais.

### DT-45: Rotina diária do Host com passeio e banho por interruptor
- **Data:** 2026-11-30 · **Task:** #540 · **Status:** Provisória
- **Decisão:** a rotina fica em `/rotina/[id]`, aberta pelo botão "Registrar rotina" do card em `/hospedagem-ativa`. Usa `POST` e `GET /api/v1/reservations/{id}/activities` (#539). O back-end trata passeio e banho como opcionais, porque o serviço não diz o que inclui; no app eles só aparecem quando o Host responde Sim em "Teve passeio?" ou "Teve banho?". A medicação só aparece quando a hospedagem tem `medications`. A hora da medicação é HH:MM de hoje, no fuso do aparelho, escolhida no seletor de hora do sistema (`TimeField`, com `@react-native-community/datetimepicker` 9.2.1, incluso no Expo Go); na web vira texto HH:MM.
- **Registros de hoje:** o GET devolve a hospedagem inteira; o app filtra pelo dia local de `registeredAt` e agrupa as partes salvas juntas; cada registro fica fechado mostrando a hora e abre ao tocar.
- **Substitui:** a rotina simples que entrou com a #537 (`src/utils/hostRoutine.ts` e `registerHostRoutine`). O check-in da #537 continua; só a tela da rotina, o serviço e os testes passam a ser os da #540.
- **Limite:** textos provisórios até o design. A simulação reaproveita `EXPO_PUBLIC_USE_SAMPLE_STAYS`.

### DT-46: Denúncia, aviso de penalidade e estado da conta com contrato proposto
- **Data:** 2026-11-30 · **Task:** #417 · **Status:** Provisória
- **Decisão:** a denúncia usa o `POST /api/v1/reports` real (#581) pelo `ReportModal`, no perfil do Host e nas mensagens da outra pessoa no chat. O aviso de penalidade (`PenaltyNoticeModal`, modal com fundo fosco por cima da Home, a pedido do Lucas) e as mensagens de conta restrita seguem um contrato proposto para a #582, ainda inexistente: `GET /api/v1/me/penalties/notices`, `POST /api/v1/me/penalties/{id}/acknowledge`, 403 com `ACCOUNT_SUSPENDED` (`endsAt`), `ACCOUNT_BANNED`, `ACCOUNT_INACTIVE` no `/me` e 429 no login do Auth.
- **Simulação:** `EXPO_PUBLIC_USE_SAMPLE_PENALTIES=true` liga avisos e denúncia de exemplo. Sem a variável, o 404 do GET de avisos vale como "sem aviso".
- **Limite:** o detalhe do Host ainda não devolve `userId`, então o "Denunciar este perfil" só aparece na simulação; o chat é simulado (DT-37), então a denúncia de mensagem só aparece com id UUID ou na simulação. Validar o contrato com o Raul.

### DT-47: Pagamento e Minhas contratações pela API real
- **Data:** 2026-11-30 · **Task:** Bug #623 · **Status:** Provisória
- **Decisão:** `/pagamento/[id]` chama `POST /api/v1/contracts/{id}/payment` com `Idempotency-Key` e só o `paymentMethodToken`. Os cartões de teste do Stripe viram tokens de teste (`4242 4242 4242 4242` → `pm_card_visa`, `4000 0566 5566 5556` → `pm_card_visa_debit`, `4000 0000 0000 0002` → `pm_card_chargeDeclined`); outro número mostra "Use um cartão de teste" sem chamar o back-end. A contratação só vira "Confirmada" pelo webhook do Stripe no back-end. Substitui a simulação da DT-39.
- **Tentativas:** a recusa descarta a `Idempotency-Key`, porque o back-end devolve a tentativa já decidida para a mesma chave; rede e 503 mantêm a chave. `pending` e 409 `PAYMENT_IN_PROGRESS` consultam `GET /api/v1/contracts/{id}/payment` a cada 2 s, até 10 vezes, com "Processando pagamento…" na tela. 403 `PROFILE_INCOMPLETE` leva a `/perfil/editar` e 403 `ACCOUNT_RESTRICTED` volta, os dois sem "Tentar novamente" (padrão do #605).
- **Notificação:** a notificação de contratação do Tutor (pagamento aprovado, aceite) abre `/acompanhamento/[id]` da contratação real.
- **Minhas contratações:** `listMyReservations` usa `GET /api/v1/me/contracts?pageSize=50` e converte o item para o formato do App (`accepted` → `confirmed`, `checked_in` → `in_progress`, `hospedagem` → `Pet Hotel`...). Conta sem perfil de Tutor recebe 403 `PROFILE_INCOMPLETE`, tratado como lista vazia. A solicitação simulada de visita e passeio (DT-36) não aparece mais na lista.
- **Aba Reservas:** `reservationsTabPath()` consulta `GET /api/v1/me/host` ou `GET /api/v1/me/provider` para abrir as solicitações recebidas pelo prestador aprovado (`/reservas`). Os demais entram nas próprias contratações (`/minhas-contratacoes`). O seletor só aparece quando o prestador também tem perfil de Tutor completo no `/me`. Os rótulos são Tutor, Anfitrião, Pet Sitter e Pet Walker.
- **Limite:** o atalho de cartões de teste não serve para cartão real; o fluxo real usa o SDK `@stripe/stripe-react-native` (development build). A lista mostra só a primeira página (50). Quem é Tutor e Host aprovado vê as Solicitações na aba e fica sem atalho na barra para as próprias contratações.
### DT-50: Cards da Home vindos de `GET /api/v1/hosts/search`
- **Data:** 2026-11-30 · **Task:** a criar · **Status:** Provisória
- **Decisão:** a Home chama `searchHosts` sem filtros ao abrir. A lista "disponíveis" usa a ordem da API (menor diária primeiro) e "Mais populares" ordena no app por nota e, na igualdade, por número de avaliações (`src/utils/popularHosts.ts`). Quem não tem nota vem por último. Cada lista mostra até 10 cards. O toque abre `/host/{hostId}` com o id real. A tela tem estados de carregamento (`Skeleton`), erro com "Tentar de novo" e lista vazia.
- **Título:** a seção passou de "próximos de você" para "disponíveis", porque o app não tem a localização nem a cidade do Tutor (o `GET /me` não devolve endereço).
- **Limite:** o back-end não tem rota de destaques ou popularidade, e a ordenação é feita só entre os 50 primeiros resultados da API. Os chips Pet-Sitter e Pet-Walker usam `GET /api/v1/providers/search` com a cidade fixa `São Paulo` (`CARE_CITY` no `home.tsx`), onde estão os cuidadores de teste, até o app ter a cidade do Tutor. Esses cards mostram "/visita" ou "/passeio", não têm foto nem nota (a busca não manda), não têm "Mais populares" e abrem o detalhe em `/host/{providerId}` (DT-51). O avatar e a cidade do cabeçalho continuam de exemplo. Nenhum backend foi alterado.

### DT-51: Detalhe de Pet Sitter e Pet Walker na mesma tela do hotel
- **Data:** 2026-11-30 · **Task:** a criar · **Status:** Provisória
- **Decisão:** `getHostPage(id)` chama `GET /api/v1/hosts/{id}` e, se a resposta for 404, tenta `GET /api/v1/providers/{id}` (#583). Os dois usam o id do prestador. O detalhe do cuidador é convertido para `HostDetails` (`careToHostDetails`), com o campo extra `care` (bairros, medicação, duração do passeio). Assim a tela `/host/[id]`, o chat e a solicitação de serviço abrem os dois tipos sem parâmetro novo na rota. Erro diferente de 404 no `/hosts` não tenta o `/providers`.
- **Tela:** no cuidador, o preço mostra "/ visita" ou "/ passeio"; "Disponibilidade" dá lugar a "Serviço" (duração e medicação); "Endereço" vira "Área de atendimento" com os bairros. Comodidades, Requisitos e Rotina só aparecem quando têm itens: o cuidador não recebe os dados de exemplo do hotel. O 404 mostra "Não encontrado", porque a tela não sabe o tipo.
- **Limite:** o cuidador abre com uma requisição a mais (o 404 do hotel). A API de cuidadores não manda galeria, descrição, espécies aceitas nem avaliações.

### DT-52: Solicitação de visita e passeio pelo `POST /api/v1/service-requests`
- **Data:** 2026-11-30 · **Task:** a criar (continuação da #565) · **Status:** Provisória
- **Decisão:** `createServiceRequest` envia `serviceId`, `petId`, `date`, `startTime`, `endTime` (só na visita), `address` estruturado, `tutorAbsent`, `accessInstructions` e `medications` (lista), com a `Idempotency-Key` no cabeçalho. Nenhum campo fora do contrato vai no corpo. As regras locais ficam em `src/utils/serviceRequestForm.ts`, iguais às do back-end.
- **Formulário:** o endereço virou campos (CEP, rua, número, complemento, bairro, cidade e UF), com a cidade preenchida pela do prestador. A visita tem duração de 1, 2 ou 3 horas, que vira o `endTime`. O medicamento tem nome, horários, duração e forma de dar, e só aparece quando o prestador administra medicação (`care.administersMedication`).
- **Erros:** `PERIOD_UNAVAILABLE`, `PET_ALREADY_BOOKED`, `IDEMPOTENCY_KEY_REUSED`, `PROFILE_INCOMPLETE` e os campos do `VALIDATION_ERROR` (incluindo `address.*`, `endTime` e `medications.*`) aparecem na tela.
- **Limite:** Minhas contratações já lê `GET /api/v1/me/contracts` (DT-47), que traz a solicitação criada. O CEP não preenche a rua sozinho. Não testado contra a API real.

### DT-53: Conversa da contratação pela API e pelo WebSocket
- **Data:** 2026-12-01 · **Task:** Bug #629 · **Status:** Aceita
- **Decisão:** com `contractId` (Minhas contratações, Solicitações, "Tire suas dúvidas") ou `conversationId` (notificação), `/chat/[id]` abre a conversa real: `POST /api/v1/contracts/{id}/conversation`, histórico em `GET /api/v1/conversations/{id}/messages` (50 últimas) e mensagens novas pelo WebSocket `/ws` (`services/chatSocket.ts`). Substitui as DT-37 e DT-38.
- **WebSocket:** token no header do handshake, nunca na URL. `send` leva `clientId`; o balão fica "Enviando…" até a confirmação e a mesma mensagem não aparece duas vezes (`message.id`). Queda: reconecta com espera crescente (1 s a 30 s), faz `join` de novo, busca o histórico e reenvia as pendentes com o mesmo `clientId`. Fechamento 4001 (token vencido) ou primeira recusa do handshake renovam pelo refresh; refresh recusado leva ao login.
- **Papel:** o lado de cada mensagem vem do `role` que o back-end devolve (conversa, histórico e `joined`), não do parâmetro da rota. Sem o campo (back-end antigo), vale o `role` da rota.
- **"Tire suas dúvidas":** só aparece no detalhe do Host quando o Tutor tem contratação não cancelada com ele, e abre a conversa dela. O back-end não tem conversa sem contratação; liberar contato antes da reserva contraria a decisão de 25/10/2026 e depende da PO.
- **Sem conversa de exemplo:** saíram o `SAMPLE_CHAT`, a faixa "Interesse em reservar" (`BookingInterest`) e o assistente; `/chat/[id]` sem contratação mostra "Conversa não encontrada".
- **Reservas do Host:** a tela `/reservas` mostra as pendentes e, abaixo, "Aguardando pagamento" (`status=awaiting_payment`, aceitas sem pagamento) e "Confirmadas" (`status=accepted`), todas com "Falar com o Tutor". As seções extras falham sem derrubar as pendentes.
- **Limite:** campo de mensagem só com texto (sem anexo e áudio). Salas em memória no back-end: uma instância (#576).

### DT-54: Cadastro de Pet Sitter e Pet Walker nas telas do cadastro do Host
- **Data:** 2026-12-01 · **Task:** #635 · **Status:** Aceita
- **Decisão:** o cadastro de cuidador reaproveita `/cadastro-host` (etapas 1 e 2 e análise) e o `HostRegistrationContext`, que ganhou `providerType`. A escolha entre Pet Sitter e Pet Walker fica em `/cadastro-host/tipo`, antes do primeiro rascunho, porque o back-end não deixa trocar o tipo depois (`PROVIDER_TYPE_CONFLICT`). O serviço escolhe a rota pelo tipo: `/api/v1/me/host` para hotel e `/api/v1/me/provider` para cuidador, nas mesmas funções, com `'hotel'` como padrão.
- **Campos do cuidador:** sem capacidade, estrutura do espaço, cômodos e mapa. Entram o raio de atendimento em km (aceita vírgula, até 2 casas), a experiência (`lt_1`, `1_3`, `gt_3`) e se administra medicamentos (sempre enviado como booleano). O `personType` sai do documento: 14 dígitos é `pj`, senão `pf`. A qualificação é um documento opcional; o back-end aceita, mas não exige.
- **Entrada e status:** o `useHostProfile` busca `/me/host` e, se não houver, `/me/provider` (a conta tem no máximo um prestador). O Perfil mostra os dois convites para quem não tem cadastro. Cuidador aprovado vê "Ver cadastro", que abre a análise; o painel do Anfitrião devolve o cuidador ao Perfil.
- **Limite:** a disponibilidade (cidade, bairros, horários e preço em `PUT /api/v1/me/provider/availability`) só é aceita depois da aprovação e ainda não tem tela; sem ela o cuidador aprovado não aparece na busca. O aviso de termos continua com o texto da hospedagem.

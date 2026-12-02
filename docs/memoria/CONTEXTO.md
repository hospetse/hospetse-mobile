# Contexto do projeto: Hospetse Mobile

> Resumo principal para retomar o trabalho. Mantenha curto e fiel ao código.
> Última atualização: 2026-11-30. A Task 293 está implementada localmente na branch `feature/293-implementar-a-edicao-de-dados-pessoais-no-mobile`, baseada no `develop` após o merge do PR !136 (`f0df472`). A task foi ajustada pela PO para completar perfil; edição de perfis completos ficou para a Sprint 10.
>
> Os repositórios `hospetse-backend` e `hospetse-auth-service` estão clonados em `HOSPETSE/`, ao lado deste. Use-os para ler as rotas reais (rodar `git pull` antes). Não edite sem pedido.

## Objetivo

App mobile do Hospetse para tutores encontrarem e contratarem cuidadores de pets (Pet-Hotel, Pet-Sitter e Pet-Walker). É um projeto acadêmico (TCC da Escola de TI): o código precisa ser simples de explicar numa banca.

- Repositório: `hospetse-mobile` no Azure DevOps (organização `escola-ti`, projeto `Hospetse`).
- Outros repositórios do projeto: `hospetse-auth-service` (Auth Server), `hospetse-backend` (back-end principal) e `hospetse-frontend` (web).
- Decisões de arquitetura do projeto inteiro (ADR-001 a ADR-014): Wiki do Azure DevOps, em Index > Desenvolvimento > Arquitetura.

## Tecnologias

- Expo SDK 58, React Native 0.88, React 19.3 e TypeScript 6 (`strict`).
- Expo Router 58: cada arquivo em `src/app/` é uma rota.
- Fontes Poppins (`@expo-google-fonts/poppins`), carregadas em `src/app/_layout.tsx`.
- `axios`: cliente HTTP do Auth Server (ADR-013).
- `expo-secure-store`: guarda os tokens (ADR-005).
- `react-native-svg`: ícones (já vem no Expo Go).
- `react-native-safe-area-context`: margens da área segura.
- Testes: Jest 30, `jest-expo` e `@testing-library/react-native`. Comando: `npm test`.
- Typecheck: `npx tsc --noEmit` (o binário local fica em `node_modules\.bin\tsc`).
- ESLint ainda não está configurado no mobile.
- Variáveis de ambiente: `EXPO_PUBLIC_AUTH_URL` e `EXPO_PUBLIC_API_URL`, no `.env.local`, que fica fora do git. O modelo é o `.env.example`, que fica no git e tem o endereço publicado. Como rodar: `README.md`.
- Endereços publicados e regras dos tokens (access token de 15 min, refresh de uma vez só, com fila): Wiki, em Desenvolvimento > Back-end > "APIs publicadas - URLs e contratos". Back-end: `https://backend-production-7298.up.railway.app`.

## Estrutura de pastas

| Caminho | Responsabilidade |
| --- | --- |
| `src/app/` | Telas (rotas do Expo Router). `_layout.tsx` carrega as fontes e envolve o app no `SignupProvider`. |
| `src/components/` | Componentes visuais reutilizáveis. |
| `src/constants/theme.ts` | Cores, fontes, espaçamentos, raios, tipografia e sombras. É a única fonte de valores visuais. |
| `src/constants/terms.ts` | Versão dos Termos de Uso enviada no cadastro. |
| `src/constants/search.ts` | Serviços (com nomes no singular e no plural), portes, comodidades filtráveis e faixa de preço. |
| `src/constants/sampleData.ts` | Usuário de exemplo e fallback de pets somente para a prévia de desenvolvimento do chat. |
| `src/constants/sampleChat.ts`, `addOns.ts` | Conversa de exemplo do chat e serviços adicionais da reserva (provisórios). |
| `src/context/SignupContext.tsx`, `SessionContext.tsx`, `PetsContext.tsx` | Dados do cadastro, perfil atual e lista de pets do Tutor, somente em memória. O `SessionContext` tem o `logout()` local (DT-25), e o `PetsContext` carrega e atualiza pets pela API (DT-29). |
| `src/services/` | `api.ts` (`authApi`, `backendApi` com token e renovação, `SessionExpiredError`), `auth.ts` (`requestPin`, `register`, `login`, `getErrorStatus`, `isRequestError`), `token-storage.ts` (SecureStore nativo), `token-storage.web.ts` (tokens em memória), `users.ts` (`GET /api/v1/me`), `pets.ts` (`GET` e `POST /api/v1/me/pets`), `notifications.ts` (`GET /api/v1/me/notifications`), `tutorProfile.ts` (`PUT /api/v1/me/tutor-profile`), `hostReservations.ts` (fila de solicitações do Host) e os serviços de Hosts e reservas do Tutor. `serviceRequests.ts` mantém o contrato simulado da #565 até a API existir; `tutorConversations.ts` mantém o histórico simulado vinculado à contratação para a #549; `tutorPayments.ts` mantém a tokenização e o pagamento de sandbox da #531. |
| `src/utils/` | Funções sem visual (`formatPhone`, `formatZipCode`, `isStrongPassword`, `requestPinErrorMessage`, `validateSignup`, `validateLogin`, `validateTutorProfile`, `validateReservation`, `calendar`, `chat`, `money` e `searchParams`, que converte a busca em parâmetros da rota). |
| `__tests__/`, `test-utils/` | Testes Jest e utilitários de teste (erros HTTP falsos, espião do console). |
| `.kiro/steering/` | Regras do Kiro: arquitetura e código (`hospetse-architecture.md`), git (`git-workflow.md`), memória (`memoria-projeto.md`) e retomada (`retomar-contexto.md`, manual). |
| `AGENTS.md` | Regras do Expo e a seção "Project memory", que inclui o `memoria-projeto.md`. É o único arquivo de regras que o Kiro carrega quando o workspace é aberto na pasta `HOSPETSE`. |
| `docs/memoria/` | Esta documentação de memória do desenvolvimento. |

## Telas

| Rota | Arquivo | Estado atual |
| --- | --- | --- |
| `/` | `index.tsx` | Login integrado ao Auth. Mostra erros de e-mail e senha juntos, salva tokens, busca `GET /api/v1/me` e só então abre a Home com perfil real. Falha no `/me` mantém a sessão e permite nova tentativa. |
| `/cadastro` | `cadastro.tsx` | Tela única com nome, e-mail, senha, confirmação e termos. Mostra todos os erros de formato juntos, embaixo de cada campo, antes do envio. Chama `request-pin`, guarda os dados (sem a confirmação) no `SignupContext` e vai para `/codigo`. 409 volta ao login com o aviso; 400 aparece no campo de e-mail; os outros erros abrem o `ErrorModal`. |
| `/codigo` | `codigo.tsx` | Integrado ao Auth. Após `register`, salva tokens, busca `GET /api/v1/me` e exibe a confirmação na própria rota antes de abrir a Home. Se `/me` falhar, mantém a sessão e oferece nova tentativa. Reenvio do código a cada 60 s. Em modo dev, tem o atalho temporário "Abrir Home (temporário)" (ligado à #261). |
| `/recuperar-senha` | `recuperar-senha.tsx` | Só valida o formato do e-mail no aparelho; não chama nenhuma API. |
| `/home` | `home.tsx` | Visual completo da task #472. Os cards vêm de `GET /api/v1/hosts/search` (DT-50), com carregamento, erro e lista vazia; avatar e cidade do cabeçalho ainda são de exemplo. Depois do cadastro, mostra o nome e o aviso de perfil incompleto a partir do `SessionContext`, carregado do `/me`; os demais fluxos mantêm o fallback de exemplo. O campo de busca e a aba Buscar abrem o `SearchModal`. |
| `/resultados` | `resultados.tsx` | **#480.** Recebe `city`, `checkIn`, `checkOut`, `service` e `petId` pela rota. O título mostra a contagem e o serviço ("1 Pet-Sitter encontrado"). Lista vertical de `PetCard`, com o botão `tune` que abre o `FiltersModal` (com o número de filtros ativos) e o estado vazio com "Ajustar filtros". O campo e a aba Buscar refazem a busca. **#518:** dados reais do `GET /api/v1/hosts/search`, com erro e "Tentar de novo". |
| `/host/[id]` | `host/[id].tsx` | **#480.** Detalhe do Host no formato do `GET /api/v1/hosts/{id}` (#479), com dados reais desde a #518 (comodidades, requisitos e rotina ainda de exemplo): capa, nome, preço por noite, bairro e cidade, nota, comodidades, disponibilidade (datas da busca), descrição com "Ler mais", rotina com "Ler mais" que abre o `RoutineModal` (#519), galeria com "+N", endereço e requisitos. Rodapé com "Tire suas dúvidas", que abre o chat (#520), e ação de reserva. Para buscas de Pet Sitter ou Pet Walker, a ação abre `/solicitar-servico/[id]` da #565. Tem carregamento (`Skeleton`) e "Hospedagem não encontrada". |
| `/solicitar-servico/[id]` | `solicitar-servico/[id].tsx` | **#565.** Solicitação simulada de visita ou passeio: o fluxo é escolhido pelo `providerType` (`pet_sitter` ou `pet_walker`) retornado pelo prestador, não pelo filtro da busca. Permite pet, data, horário, endereço, instruções de acesso quando o Tutor está ausente, medicação quando o serviço simulado oferece esse cuidado, resumo de preço, erros provisórios e entrada em Minhas contratações. |
| `/chat/[id]` | `chat/[id].tsx` | **#520/#549/#552.** Chat do Host aberto pelo detalhe ou por uma contratação. Com `conversationId`, Tutor e Host compartilham o histórico simulado; a Task #552 adiciona envio/recebimento em tempo real simulado, ciclo de conexão e bloqueio de envio para contratações encerradas. Sem `conversationId`, mantém o chat de exemplo anterior. |
| `/reservas` | `reservas.tsx` | Lista as solicitações pendentes recebidas pelo Anfitrião via `GET /api/v1/me/host/reservations` (#486), ou por Pet Sitter e Pet Walker via `GET /api/v1/providers/me/requests` (#567). Exibe a categoria do prestador e só oferece o seletor se a conta também tiver perfil de Tutor completo. |
| `/reserva-host/[id]` | `reserva-host/[id].tsx` | **#492.** Detalhe da solicitação para o Host, com confirmação de aceite, recusa com motivo obrigatório, dados médicos/comportamentais do pet e mensagens de conflito. |
| `/agenda-host` | `agenda-host.tsx` | **#483.** Agenda mensal do Host com dias livres, bloqueados e ocupados, capacidade, legenda, bloqueio por período e desbloqueio de dia, usando as rotas da #482 (DT-29). |
| `/pets` | `pets.tsx` | **#371.** Lista os pets ativos do Tutor, com carregamento, estado vazio, erro com nova tentativa e acesso ao cadastro. |
| `/minhas-contratacoes` | `minhas-contratacoes.tsx` | **#534.** Lista as contratações do Tutor via `GET /api/v1/me/contracts`, com ações para pagamento, acompanhamento e chat. Usuários com perfil de Tutor completo e cadastro de prestador aprovado podem alternar para as solicitações recebidas. |
| `/pagamento/[id]` | `pagamento/[id].tsx` | **#531.** Tela de pagamento simulada com resumo da contratação, cartão tokenizado em sandbox, validação, aprovação, recusa, nova tentativa e comprovante. A contratação muda para confirmada apenas no mock. |
| `/acompanhamento/[id]` | `acompanhamento/[id].tsx` | **#543.** Timeline provisória do serviço, com Host, pet, período, status atual e atualização periódica simulada. A integração real depende da API do backend. |
| `/notificacoes` | `notificacoes.tsx` | **#556.** Lista as notificações do usuário autenticado, em ordem da mais recente para a mais antiga, com estados de carregamento, vazio e erro e acesso ao conteúdo relacionado. |
| `/perfil/editar` | `perfil/editar.tsx` | **#293.** Formulário para completar o perfil do Tutor; aparece somente para perfis incompletos. Nome e e-mail são somente leitura. CPF, data de nascimento, telefone, contato de emergência e endereço são preenchidos antes do `PUT`. |
| `/perfil`, `/cadastro-host/analise`, `/anfitriao` | `perfil.tsx`, `cadastro-host/analise.tsx`, `anfitriao.tsx` | Consultam `GET /api/v1/me/host` e, sem Host, `GET /api/v1/me/provider` ao ganhar foco (DT-54). O Perfil oferece os convites de Host e de cuidador, a retomada, a análise ou o painel conforme a resposta. O painel é só do Host, exige aprovação confirmada e consulta o saldo em `GET /api/v1/me/provider/balance`. |
| `/cadastro-host/tipo` | `cadastro-host/tipo.tsx` | **#635.** Escolha entre Pet Sitter e Pet Walker antes das etapas do cadastro, que são as mesmas do Host (DT-54). |
A busca (#477) é um modal por cima da Home ou dos resultados, não uma rota. Os filtros também são um modal (`FiltersModal`), aberto pelos resultados.

Telas que o código já indica e que ainda não existem: Reservas e Perfil (abas da Home e "Ver minhas reservas") e conclusão do perfil do Tutor (ADR-011; a rota `PUT /api/v1/me/tutor-profile` existe no back-end). Para a lista completa, consulte o Figma e a Wiki (Desenvolvimento > Front-end > Fluxo de Telas).

## Componentes reutilizáveis

| Componente | Uso |
| --- | --- |
| `Button` | Botão laranja padrão, com `loading` (desabilita e mostra um indicador). |
| `CodeInput` | Caixas de dígitos do código (PIN). |
| `InfoIcon` | Ícone "i" laranja das dicas de formulário. |
| `Skeleton` | Bloco que pulsa durante o carregamento. Usado nos resultados e no detalhe do Host. |
| `Icon` | Ícones Material Symbols Outlined. A lista está em `ICON_PATHS`, no `Icon.tsx`. |
| `UserHeader` | Foto, nome e cidade do Tutor, o sino com `onNotifications` e, com `onLogout`, o botão "Sair". Usado na Home e nos resultados. |
| `NotificationCard` | Card de notificação com ícone, título, texto, data, estado não lido e acesso ao conteúdo relacionado. |
| `FiltersModal` | Filtros em tela cheia: tipo de serviço, porte, faixa de preço e comodidades, com "Limpar filtros" e "Aplicar Filtros". Exporta `ResultFilters` e `EMPTY_RESULT_FILTERS`. |
| `PriceSlider` | Barra de preço máximo feita só com Views (sem biblioteca), com ações de aumentar e diminuir para o leitor de tela. |
| `AmenityItem` | Comodidade do Host: ícone num círculo e nome. |
| `RoutineModal` | Rotina do Host, que sobe por baixo: etapas por período (manhã, tarde, noite) com horário e descrição, garantia veterinária e "Fechar" (DT-21). |
| `ChatBubble` | Balão de mensagem do chat: Tutor à direita em laranja; Assistente e Host à esquerda, com selo e sugestões rápidas. |
| `BookingInterest` | Faixa "Interesse em reservar" do chat: datas, valor, pet e "Ver detalhes". |
| `ChatInput` | Campo de mensagem com anexo e microfone (sem ação) e envio, desligado com o campo vazio. |
| `OutlineButton` | Botão secundário com borda laranja e ícone opcional. |
| `SearchModal` | Busca com 4 seções (Onde?, Para quando?, Qual serviço?, Para quem?). Exporta `SearchFilters`, `EMPTY_FILTERS`, `ServiceType` e `PetSummary`. |
| `FilterSection` | Seção que abre e fecha (título, seta opcional e conteúdo). |
| `Calendar` | Um mês com setas, dias passados desabilitados e seleção de check-in e check-out. |
| `PetOption` | Foto redonda e nome do pet, com estado escolhido. Sem foto, mostra a patinha. |
| `DateRangeModal` | Calendário por cima da tela para trocar o período, com "Confirmar datas". |
| `AddOnItem` | Serviço adicional da reserva: caixa de marcar, nome, descrição e preço por dia. |
| `ReservationSuccess` | Sucesso da solicitação: resumo do Host, datas, pet, diárias e total, "Ver minhas reservas" e "Voltar para Início". |
| `ServiceDateModal` | Calendário de um dia para escolher a data da visita ou passeio. |
| `ServiceRequestSuccess` | Sucesso da solicitação de visita ou passeio, com resumo e ações para Minhas contratações ou Início. |
| `HostRequestCard` | Card da fila do Host: status, Tutor, pet, período, valor e observações. |
| `SearchBar` | Campo de busca com lupa. |
| `FilterChip` | Chip de categoria, ativo ou inativo. |
| `PetCard` | Card de hospedagem (foto, avaliação, nome, cidade e preço), nos tamanhos `large` e `small`. |
| `BottomTabBar` | Barra inferior com as abas Home, Buscar, Reservas e Perfil (exporta o tipo `TabKey`). |
| `FieldError` | Texto de erro embaixo de um campo. Sem mensagem, não mostra nada. |
| `ErrorModal` | Aviso de erro com fundo escurecido e blur, card central, ícone Material Symbols `pet_supplies`, título, texto e botão. |

## Padrões obrigatórios

- Seguir os steerings `hospetse-architecture.md` e `git-workflow.md`.
- Nunca usar hexadecimal nem medida fixa de borda direto no componente: os valores vêm de `theme.ts`.
- Estilos em `StyleSheet.create()` no fim do arquivo. Componentes funcionais com props desestruturadas.
- Estado local com `useState`. Context só quando o dado precisa passar entre rotas.
- Parâmetros de rota servem só para valores leves (id, primeiro nome).
- Sombras: as telas antigas usam `shadow*` (laranja). A Home usa `boxShadow` com `theme.shadow.soft`, `card`, `bar` e `active`.
- Ícone novo: adicione o caminho SVG oficial do Material Symbols em `ICON_PATHS`, no `Icon.tsx` (veja a DT-01).
- Expo: use `npx expo install` para dependências e, antes de usar uma API, confira a documentação da versão 58 (veja o `AGENTS.md`).

## Integrações

- Auth Server (`EXPO_PUBLIC_AUTH_URL`): `POST /api/v1/auth/request-pin`, `POST /api/v1/auth/register`, `POST /api/v1/auth/login` e `POST /api/v1/auth/refresh`. Não há rota de logout (#297 removida): o logout é local (DT-25).
- Validade dos tokens: access token de 15 minutos; refresh token de 30 dias, de uso único e rotativo.
- Contratos atuais: `https://auth-service-production-36e0.up.railway.app/docs` e `https://backend-production-7298.up.railway.app/docs` (o arquivo é o `/docs/openapi.yaml`).
- Tokens: SecureStore (Keychain ou Keystore), nunca AsyncStorage (ADR-005).
- Back-end principal (`EXPO_PUBLIC_API_URL`), pelo `backendApi` com token e renovação em fila (DT-19):
  - `GET /api/v1/hosts/search` (#476), usado nos resultados;
  - `GET /api/v1/hosts/{id}` (#479), usado no detalhe, no chat e na reserva. Manda só bairro e cidade.
  - `GET /api/v1/me/pets` (#369), usado na lista, na busca, no chat e na reserva. Os pets não têm foto.
  - `POST /api/v1/me/pets` (#369), usado no cadastro da rota `/pets/cadastro`.
  - `GET /api/v1/me/reservations` (futuro HSP-PBI-046-TSK-01), ainda não disponível; `/minhas-contratacoes` usa dados simulados.
  - `POST /api/v1/reservations` (#494), com o header `Idempotency-Key` (DT-23).
  - Solicitações de visita e passeio (#565) ainda usam `serviceRequests.ts` e atualizam o contrato simulado de Minhas contratações; a integração depende da TSK-01 do backend.
  - `GET /api/v1/me/host/reservations` (#485), usado pela lista de solicitações do Host (#486).
  - `POST /api/v1/me/host/reservations/:id/accept` e `/reject` (#491), usados na decisão do Host (#492).
  - `GET /api/v1/me/host/agenda`, `POST /api/v1/me/host/agenda/blocks` e `DELETE /api/v1/me/host/agenda/blocks/{id}` (#482), usados na agenda (#483).
  - `GET /api/v1/me/notifications` (#555), usado pela lista `/notificacoes` da #556; a API já publica tipo, referência, estado de leitura e data de criação.
  - Os filtros de serviço, comodidades e vários portes ainda não existem na API e ficam sem efeito (DT-20).
- O CORS para `localhost:8081` está liberado no Auth e no back-end. Na Web, os tokens ficam só na memória e somem no reload (DT-24).

## Restrições

- Não registrar senha, PIN, token nem dados pessoais em log, código ou nesta documentação.
- O `SignupContext` guarda os dados só em memória: eles somem ao concluir, cancelar ou fechar o app.
- Commit, push, PR e merge só com autorização da desenvolvedora.
- Bibliotecas com código nativo fora do Expo Go exigem development build: evite.

## Último estado conhecido (2026-11-30)

- O PR 106 restaurou o cadastro de Host no `develop` no commit `89702bd`, após o revert do PR 105.
- A Task 565 está implementada localmente na branch `feature/565-implementar-a-solicitacao-de-visita-ou-passeio-no-mobile`; ainda não foi commitada nem enviada.
- A #565 criou `/solicitar-servico/[id]`, o contrato simulado de solicitação e os testes do fluxo de visita/passeio. O fluxo agora depende do `providerType` do prestador; a busca não escolhe mais a ação.
- A validação local passou: `npx tsc --noEmit`, 21 suítes e 214 testes Jest, `npx expo install --check` e `npx expo export --platform web` com 1031 módulos. O `expo-doctor` fixado em `1.21.9` apontou 19/20 checks por versões do Expo já presentes na base, não introduzidas nesta correção.
- A integração real da #565 depende das tasks backend HSP-PBI-043-TSK-01/#564 e do detalhe de cuidadores #583. A integração real da #549/#552 depende da TSK-02 do backend HSP-PBI-055. Nenhum backend foi alterado.
- A #549 está implementada e mergeada no PR 107; a #552 está sendo implementada nesta branch nova a partir do `develop` já atualizado (`db1ab83`). A conversa agora possui transporte simulado em tempo real, histórico compartilhado, envio por papel e bloqueio de contratação encerrada.
- A #531 está implementada localmente na branch `feature/531-implementar-a-tela-de-pagamento-com-cartao-e-nova-tentativa-no-mobile`, baseada no `develop` após o PR 132 (`e1878fa`). O pagamento usa tokenização e gateway de sandbox simulado; nenhum dado de cartão é persistido.
- A validação da #531 passou: `npx tsc --noEmit`, 24 suítes e 222 testes Jest e `node node_modules/expo/bin/cli export --platform web` com 1033 módulos. A implementação permanece local e ainda não foi commitada nem enviada.
- A #556 está implementada na branch `feature/556-implementar-a-lista-de-notificacoes-no-mobile`, com o commit `62a001a` enviado ao remoto e o PR !136 aberto para a `develop`. A tela `/notificacoes` consulta o endpoint publicado, mostra carregamento, vazio, erro e itens não lidos, e os ícones de notificações existentes agora abrem a nova rota.
- A validação da #556 passou: `npx tsc --noEmit`, 26 suítes e 231 testes Jest e `npx expo export --platform web` com 1039 módulos. Nenhum backend foi alterado.
- A integração do destino de contratação ainda usa a tela provisória de Minhas contratações (#534), o chat ainda é simulado (#549/#552), e marcação como lida e push ficaram fora da task.
- A integração real depende da TSK-01 do backend HSP-PBI-067. Nenhum backend foi alterado.
- A #293 está implementada localmente; a correção do Bug #605 está na branch `fix/605-cadastrar-pet-fica-em-loop-quando-o-perfil-do-tutor-esta-incompleto`, baseada na implementação da #293. A rota `/perfil/editar` agora é o fluxo de completar perfil e só aparece para usuários incompletos. Ela envia o formulário completo para `PUT /api/v1/me/tutor-profile`, recarrega o `/me` após salvar e usa campos vazios para dados que o GET atual não retorna. A edição de perfis completos foi movida pela PO para a Sprint 10.
- A validação da #293 passou: `npx tsc --noEmit`, 27 suítes e 234 testes Jest e `npx expo export --platform web` com 1043 módulos. Nenhum backend foi alterado.
- O PR !148 está aberto para a `develop`; falta validação visual no Expo Go e revisão.
- A correção local do fluxo de pets para Tutor com perfil incompleto está pronta na branch `fix/605-cadastrar-pet-fica-em-loop-quando-o-perfil-do-tutor-esta-incompleto`, vinculada ao Bug #605 e ao PR !158: os erros 403 levam de volta ao `/perfil` e o item "Completar perfil" aparece primeiro na conta.
- A correção foi coberta por `__tests__/pets-profile-test.tsx`; nenhum backend foi alterado.

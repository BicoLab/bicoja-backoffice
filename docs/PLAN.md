# Plano de construção do backoffice do Bico Já

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas de seleção (`- [ ]`) para acompanhamento.

**Objetivo:** o painel web da equipe do Bico Já: conferir cadastros, analisar denúncias e contestações, suspender contas e acompanhar serviços, pagamentos e usuários.

**Arquitetura:** app React de página única, uma pasta por tela em `src/pages/`. Toda chamada ao servidor passa por um objeto `api` com as mesmas funções em duas implementações: `httpApi` (o backend de verdade) e `mockApi` (dados em memória que seguem o contrato). A escolha vem de `VITE_API_MODE`, então as telas são construídas antes do backend ficar pronto.

**Stack:** React (última estável) com Vite, JavaScript, React Router, Vitest + React Testing Library + `@testing-library/user-event` + jsdom, Playwright MCP para a conferência no navegador.

**Especificação:** `bicoja-backend/docs/DESIGN.md` (seção 7 e regras da 5.6) e o contrato `bicoja-backend/docs/API.md`. A tela de referência é `app-bicoja/design-system/telas/painel-admin.html` (repositório `BicoLab/app-bicoja`, privado).

## Restrições gerais

- JavaScript (sem TypeScript), componentes de função, sem biblioteca de estado global: `useState`/`useReducer` e um `ApiContext` + `AuthContext`.
- Visual: só o `ds.css` do design system, copiado para `src/ds/ds.css` com a primeira linha `/* copiado de BicoLab/app-bicoja design-system/ds.css @ <commit> */`. Cores só pelos tokens com papel (`--texto`, `--acao`, `--ok`...), nunca um código de cor solto. Ícones Material Symbols Rounded sempre como `<span translate="no" className="ic">nome</span>`. Casca do painel: `.adm`, `.adm-menu`, `.adm-topo`, `.adm-conteudo`, como em `painel-admin.html`. Tema claro e escuro pela chave `bj-tema` no `localStorage`, como no design system.
- O `ds.js` **não** é usado (ele mexe no DOM direto e briga com o React): modais, avisos, menus e gaveta viram componentes React em `src/ds/` que usam as mesmas classes do `ds.css` (decisão do Claude).
- Textos da interface em português (pt-BR); "contratante" e "profissional", nunca "empregador/empregado". Seguir `app-bicoja/prototipo/design-sem-cara-de-ia.md`.
- Valores: `R$ 1.234,56` (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`); datas `dd/MM/aaaa` e horas `HH'h'mm` no fuso `America/Cuiaba`.
- Configuração: `VITE_API_MODE` (`mock` ou `http`, padrão `mock`), `VITE_API_URL` (padrão `http://localhost:8080/api`). O servidor de desenvolvimento roda em `http://localhost:5173` (a origem liberada no CORS do backend).
- O token fica no `sessionStorage` (chave `bj-admin-token`), não no `localStorage`.
- **Git (fluxo do Rafael para a BicoLab):** cada tarefa tem seu próprio branch, criado a partir de `development` (por exemplo `feat/03-documents`), com o commit da tarefa. O branch entra em `development` (`git merge --no-ff`), os testes rodam em `development` e, com tudo passando, `development` entra em `main`, que é a versão de release. Os pushes vão para a BicoLab. Integração com API externa (pagamento de verdade, Serpro, SMS etc.) só quando o Rafael avisar.
- Depois de cada tarefa com tela: abrir no navegador (Playwright MCP) com `npm run dev`, exercitar a mudança e tirar uma captura, como pede o CLAUDE.md do Rafael.

## Pontos de atenção na revisão

1. **Sessão vencida no meio do trabalho**: qualquer resposta `401` leva à tela de entrar, com o aviso "Sua sessão terminou. Entre de novo.", sem perder a tela de destino. Teste na Tarefa 2 (`http_on401_callsOnUnauthorized`) e na Tarefa 3 (`expiredSession_redirectsToLoginWithNotice`).
2. **Clique duplo em Aprovar, Devolver, Suspender ou Decidir**: o botão fica desabilitado enquanto a requisição está em andamento, e só uma chamada sai. Teste na Tarefa 4 (`approve_doubleClick_sendsOneRequest`).
3. **Motivo só com espaços** conta como vazio ("Escreva o motivo. A pessoa recebe esse texto."). Testes nas Tarefas 4 e 5.
4. **Foto do documento que não carrega** (arquivo apagado, 403): mostra um quadro "Não foi possível carregar a imagem" e a conferência continua possível. Teste na Tarefa 4 (`detail_documentFails_showsPlaceholder`).
5. **Lista vazia ou erro do servidor**: cada lista tem estado vazio com texto próprio e, em erro, a mensagem do `ApiError` com o botão "Tentar de novo". Teste na Tarefa 6 (`reports_serverError_showsMessageAndRetry`).

---

### Tarefa 1: Projeto, design system e casca do painel

**Arquivos:**
- Criar: `package.json`, `vite.config.js` (com `test: { environment: 'jsdom', setupFiles: './src/test/setup.js' }`), `index.html`, `.gitignore`, `.env.example`, `README.md`
- Criar: `src/main.jsx`, `src/App.jsx`, `src/ds/ds.css`, `src/ds/Icon.jsx`, `src/ds/Chip.jsx`, `src/ds/Modal.jsx`, `src/ds/Drawer.jsx`, `src/ds/Toast.jsx`, `src/ds/EmptyState.jsx`, `src/ds/theme.js`, `src/layout/AdminLayout.jsx`, `src/format.js`, `src/test/setup.js`
- Teste: `src/layout/AdminLayout.test.jsx`, `src/format.test.js`

**Interfaces:**
- Produz:
  - `AdminLayout({ children })`: menu com os grupos e itens de `painel-admin.html`: **Pendências** (`/`), **Cadastros** (`/cadastros`), **Denúncias** (`/denuncias`), **Serviços** (`/servicos`), **Pagamentos** (`/pagamentos`); grupo "Pessoas": **Usuários** (`/usuarios`), **Suspensões** (`/suspensoes`). O item da rota atual tem `aria-current="page"`. Topo com o nome do administrador, a chave de tema e "Sair".
  - `format.js`: `money(number): string`, `date(iso): string`, `dateTime(iso): string`, `age(birthDate, today): number`, `cpfMasked(cpf): string` (`•••.982.247-••`).
  - Componentes `Chip({ tone /*ok, inf, at, er*/, children })`, `Modal({ open, title, onClose, footer, children })` (usa `<dialog>`), `Drawer({ open, title, onClose, children })`, `Toast` com `useToast().show(text, tone)`, `EmptyState({ icon, title, text })`.
  - `theme.js`: `getTheme()`, `toggleTheme()` com a chave `bj-tema` e o atributo `data-tema` no `<html>`.

- [ ] **Passo 1: Escrever os testes que falham**
  - `AdminLayout.test.jsx`: `menu_showsSevenItemsInOrder`; `menu_marksCurrentRoute`.
  - `format.test.js`: `money(220)` → `"R$ 220,00"`; `money(1234.5)` → `"R$ 1.234,50"`; `dateTime("2026-12-13T07:00:00-04:00")` → `"13/12/2026, 7h00"`; `age("1991-03-14", "2026-12-21")` → `35`; `cpfMasked("52998224725")` → `"•••.982.247-••"`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Criar o projeto com `npm create vite@latest` (template `react`), instalar React Router e as bibliotecas de teste, copiar o `ds.css` e implementar.
- [ ] **Passo 4:** `npm test` → PASSA; `npm run build` sem erros; conferir no navegador o menu e a troca de tema.
- [ ] **Passo 5:** Commit `chore: create backoffice skeleton with design system`.

### Tarefa 2: Camada de API (real e simulada)

**Arquivos:**
- Criar: `src/api/http.js`, `src/api/ApiError.js`, `src/api/httpApi.js`, `src/api/mockApi.js`, `src/api/fixtures.js`, `src/api/ApiContext.jsx`, `src/api/useAsync.js`
- Teste: `src/api/http.test.js`, `src/api/mockApi.test.js`

**Interfaces:**
- Consome: o contrato `API.md` (seção Administração, `POST /auth/login`, `GET /me`, `GET /files/{key}`).
- Produz:
  - `createHttp({ baseUrl, getToken, onUnauthorized })` → `{ get(path, query), post(path, body), getBlob(path) }`. Respostas não-2xx viram `ApiError { status, message, fields }`; sem resposta (servidor fora) vira `ApiError` com `status: 0` e a mensagem "Não foi possível falar com o servidor".
  - O objeto `api` (mesmas funções em `httpApi(http)` e `mockApi(fixtures)`), cada uma devolvendo uma `Promise`: `login(email, password)`, `me()`, `pending()`, `users({ status, works, page })`, `user(id)`, `approveUser(id)`, `rejectUser(id, reason)`, `suspendUser(id, days, reason)`, `suspensions()`, `revokeSuspension(id)`, `reports({ status, page })`, `report(id)`, `decideReport(id, decision)`, `disputes({ status, page })`, `decideDispute(id, decision, note)`, `jobs({ status, page })`, `job(id)`, `payments({ type, page })`, `fileUrl(key)` (devolve uma URL `blob:`).
  - `mockApi` guarda o estado em memória: aprovar muda o status do usuário, decidir uma denúncia fecha a denúncia, e assim por diante. As `fixtures` usam as pessoas e casos de `painel-admin.html` (D-118 grave com suspensão automática, D-117 moderada, C-031, os pagamentos de dezembro). `mockApi.login` aceita `admin@bicoja.dev` / `senha-demo-123` e recusa outra senha com o mesmo `ApiError` 401 do backend.
  - `ApiProvider({ api, children })` e `useApi()`; `useAsync(fn, deps)` → `{ data, error, loading, reload }`.

- [ ] **Passo 1: Escrever os testes que falham**
  - `http.test.js` (com `fetch` simulado): `http_sendsBearerToken`; `http_errorBody_becomesApiError` (`{ message, fields }` preservados); `http_on401_callsOnUnauthorized`; `http_networkFailure_becomesStatus0`.
  - `mockApi.test.js`: `approveUser_changesStatusToApproved`; `rejectUser_blankReason_rejectsWith400` (`"   "` conta como vazio); `decideReport_closesReport`; `login_wrongPassword_rejectsWith401Message`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA.
- [ ] **Passo 5:** Commit `feat: api layer with http and mock implementations`.

### Tarefa 3: Entrar, sair e proteger as rotas

**Arquivos:**
- Criar: `src/auth/AuthContext.jsx`, `src/auth/RequireAdmin.jsx`, `src/pages/login/LoginPage.jsx`
- Modificar: `src/App.jsx`
- Teste: `src/pages/login/LoginPage.test.jsx`, `src/auth/RequireAdmin.test.jsx`

**Interfaces:**
- Produz: `AuthProvider`, `useAuth()` → `{ user, login(email, password), logout(), expired }`. Depois do login chama `api.me()`; se `admin` for falso, apaga o token e mostra "Esta conta não é da equipe do Bico Já". `RequireAdmin` manda para `/login?volta=<rota>` sem sessão.

- [ ] **Passo 1: Escrever os testes que falham**
  - `LoginPage.test.jsx`: `login_wrongPassword_showsMessage` ("E-mail ou senha incorretos"); `login_nonAdmin_showsNotTeamMessage`; `login_success_goesToReturnRoute`; `login_emptyFields_showsFieldErrors`.
  - `RequireAdmin.test.jsx`: `noSession_redirectsToLogin`; `expiredSession_redirectsToLoginWithNotice` ("Sua sessão terminou. Entre de novo.").
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: admin login and protected routes`.

### Tarefa 4: Cadastros

**Arquivos:**
- Criar: `src/pages/signups/SignupsPage.jsx`, `src/pages/signups/SignupDrawer.jsx`, `src/pages/signups/RejectModal.jsx`, `src/ds/AuthImage.jsx`
- Teste: `src/pages/signups/SignupsPage.test.jsx`

**Interfaces:**
- Consome: `api.users`, `api.user`, `api.approveUser`, `api.rejectUser`, `api.fileUrl`.
- Produz:
  - Abas **Todos**, **Em análise** (`PENDING_REVIEW`), **Aprovados** (`APPROVED`), **Devolvidos** (`REJECTED`), com a contagem de cada uma. Colunas: pessoa (nome e bairro), perfil ("Trabalha" / "Só contrata"), documento ("RG e selfie" / "CNH e selfie"), enviado em, situação.
  - A gaveta "Verificar cadastro": dados, **idade**, CPF mascarado, endereço, e documento e selfie **lado a lado**; botões "Aprovar" (só em `PENDING_REVIEW`) e "Devolver" (abre o `RejectModal` com motivo obrigatório; o texto é o que a pessoa recebe).
  - `AuthImage({ fileKey, alt })` baixa a imagem com o token; se falhar, mostra "Não foi possível carregar a imagem".

- [ ] **Passo 1: Escrever os testes que falham** `SignupsPage.test.jsx` (com `mockApi`): `tab_emAnalise_listsOnlyPendingReview`; `detail_showsAgeAndBothPhotos`; `approve_movesUserToApproved_andShowsToast`; `approve_doubleClick_sendsOneRequest` *(Ponto de atenção 2)*; `reject_blankReason_showsError` *(Ponto de atenção 3)*; `reject_withReason_movesToDevolvidos`; `detail_documentFails_showsPlaceholder` *(Ponto de atenção 4)*.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador e tirar a captura.
- [ ] **Passo 5:** Commit `feat: sign-up review screen`.

### Tarefa 5: Usuários e suspensões

**Arquivos:**
- Criar: `src/pages/users/UsersPage.jsx`, `src/pages/users/UserDrawer.jsx`, `src/pages/users/SuspendModal.jsx`, `src/pages/suspensions/SuspensionsPage.jsx`
- Teste: `src/pages/users/UsersPage.test.jsx`, `src/pages/suspensions/SuspensionsPage.test.jsx`

**Interfaces:**
- Consome: `api.users`, `api.user`, `api.suspendUser`, `api.suspensions`, `api.revokeSuspension`.
- Produz:
  - Usuários: abas **Todos**, **Trabalham**, **Só contratam**; colunas: pessoa, "Faz" (habilidades ou "Só contrata"), notas como profissional e como contratante (ou "Sem notas"), número de serviços, situação ("Ativa", "Em análise", "Devolvido", "Suspensa"). A gaveta tem o botão "Suspender".
  - `SuspendModal`: "Por quanto tempo?" com **7 dias**, **30 dias**, **Sem prazo** e "Motivo" obrigatório.
  - Suspensões: colunas pessoa, motivo, desde, até ("Sem prazo" / "Até a análise" quando `origin` é `AUTOMATIC`), quem suspendeu ("Automática" ou o nome); botão "Revogar" com confirmação.

- [ ] **Passo 1: Escrever os testes que falham**
  - `UsersPage.test.jsx`: `tab_trabalham_listsOnlyUsersWhoWork`; `suspend_7days_withReason_appearsInSuspensions`; `suspend_blankReason_showsError` *(Ponto de atenção 3)*.
  - `SuspensionsPage.test.jsx`: `automaticSuspension_showsAteAAnalise`; `revoke_removesFromList`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: users and suspensions screens`.

### Tarefa 6: Denúncias

**Arquivos:**
- Criar: `src/pages/reports/ReportsPage.jsx`, `src/pages/reports/ReportDrawer.jsx`, `src/pages/reports/decisions.js`
- Teste: `src/pages/reports/ReportsPage.test.jsx`, `src/pages/reports/decisions.test.js`

**Interfaces:**
- Consome: `api.reports`, `api.report`, `api.decideReport`.
- Produz:
  - Abas **Abertas**, **Encerradas**, **Todas**; colunas: denunciado (nome e papel), motivo, gravidade (chip "Grave" `er` com ", suspenso" quando há suspensão automática; "Moderada" `at`; "Leve"), serviço, recebida.
  - `decisionsFor(severity)`: `SEVERE` → `CLOSE_ACCOUNT` "Manter a suspensão e encerrar a conta" (ajuda: "A pessoa não pode criar outra conta com o mesmo CPF"), `SUSPEND_30_DAYS` "Manter a suspensão por 30 dias", `REVOKE` "Revogar a suspensão" (ajuda: "A denúncia não se confirmou"); outras → `WARN` "Advertir" (ajuda: "A pessoa recebe um aviso e a denúncia fica no histórico"), `SUSPEND_7_DAYS` "Suspender por 7 dias", `ARCHIVE` "Arquivar" (ajuda: "A denúncia não se confirmou"). Textos de `painel-admin.html`.
  - A gaveta mostra o relato, o histórico do denunciado e as opções de `decisionsFor`; decidir fecha a denúncia.

- [ ] **Passo 1: Escrever os testes que falham**
  - `decisions.test.js`: `severe_offersCloseSuspend30Revoke`; `moderate_offersWarnSuspend7Archive`.
  - `ReportsPage.test.jsx`: `severeWithAutoSuspension_showsSuspendedChip`; `decide_closesReport_movesToEncerradas`; `reports_serverError_showsMessageAndRetry` *(Ponto de atenção 5)*; `reports_empty_showsEmptyState`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: reports screen`.

### Tarefa 7: Serviços e contestações

**Arquivos:**
- Criar: `src/pages/jobs/JobsPage.jsx`, `src/pages/jobs/JobDrawer.jsx`, `src/pages/jobs/DisputeDecision.jsx`, `src/jobStatus.js`
- Teste: `src/pages/jobs/JobsPage.test.jsx`, `src/jobStatus.test.js`

**Interfaces:**
- Consome: `api.jobs`, `api.job`, `api.disputes`, `api.decideDispute`, `api.fileUrl`.
- Produz:
  - `jobStatusLabel(status)` e `jobStatusTone(status)`: as etiquetas do `API.md` ("Em andamento" para `IN_PROGRESS`, `AWAITING_CONFIRMATION` e `DISPUTED`).
  - Filtros **Todos**, **Abertos**, **Contratados**, **Em andamento** (`IN_PROGRESS_ANY`), **Concluídos**, **Cancelados**; colunas: serviço (título, código, bairro), contratante, profissional (ou "N candidatos"), quando, valor.
  - A gaveta: contratante, profissional, chegada (método, distância, horário e a foto, se houver), pagamento (situação, valor, comissão, líquido), avaliações e, se houver contestação aberta, o motivo, o relato, a resposta do profissional e os botões **Liberar ao profissional** / **Devolver ao contratante** com uma observação.

- [ ] **Passo 1: Escrever os testes que falham**
  - `jobStatus.test.js`: todos os 7 `JobStatus` com a etiqueta certa.
  - `JobsPage.test.jsx`: `filter_emAndamento_includesDisputed`; `detail_showsCheckinPaymentAndReviews`; `openDispute_decideRelease_showsResolved`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: jobs and disputes screen`.

### Tarefa 8: Pagamentos

**Arquivos:**
- Criar: `src/pages/payments/PaymentsPage.jsx`
- Teste: `src/pages/payments/PaymentsPage.test.jsx`

**Interfaces:**
- Consome: `api.payments`.
- Produz: o aviso fixo "Na demonstração os pagamentos são simulados. Nenhum dinheiro de verdade circula."; o resumo do mês (guardado, liberado, devolvido, sacado, comissão); abas **Todos**, **Guardados**, **Liberados**, **Reembolsos**, **Saques**; colunas: data, movimento (com "Comissão retida: R$ …" nas liberações), valor, situação.

- [ ] **Passo 1: Escrever os testes que falham** `PaymentsPage.test.jsx`: `released_showsCommission` (liberação de R$ 190,00 com comissão de R$ 10,00); `tab_saques_listsOnlyWithdrawals`; `summary_showsMonthTotals`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: payments screen`.

### Tarefa 9: Pendências (tela inicial)

**Arquivos:**
- Criar: `src/pages/pending/PendingPage.jsx`
- Teste: `src/pages/pending/PendingPage.test.jsx`

**Interfaces:**
- Consome: `api.pending`, e as telas das Tarefas 4, 6 e 7 para os links.
- Produz: "Pendências: o que precisa de decisão da equipe", com a hora da última atualização e o botão "Atualizar"; para cada suspensão automática, o aviso em destaque "N denúncia grave aguardando análise" com "Analisar agora" (abre a denúncia); blocos "Cadastros a verificar", "Denúncias" e "Contestações", com a contagem e o link para a tela. Os números do menu lateral vêm do mesmo `pending()`.

- [ ] **Passo 1: Escrever os testes que falham** `PendingPage.test.jsx`: `severeAutoSuspension_showsHighlightedNotice`; `analisarAgora_opensReport`; `counts_matchPendingSummary`; `nothingPending_showsEmptyState`.
- [ ] **Passo 2:** `npm test` → FALHA.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** `npm test` → PASSA; conferir no navegador.
- [ ] **Passo 5:** Commit `feat: pending items home screen`.

### Tarefa 10: Ligar ao backend de verdade

Só começa quando as Tarefas 4, 12, 14 e 15 do backend estiverem prontas.

**Arquivos:**
- Modificar: `README.md` (como rodar com `VITE_API_MODE=http`, a conta `admin@bicoja.dev`), `src/api/fixtures.js` (só se o contrato tiver mudado)
- Teste: `src/api/contract.test.js`

- [ ] **Passo 1: Escrever o teste que falha** `contract.test.js`: para cada função do objeto `api`, `mockApi` e `httpApi` existem e chamam o mesmo caminho de `API.md` (o `httpApi` com `fetch` simulado, conferindo método e URL).
- [ ] **Passo 2:** `npm test` → FALHA (se faltar alguma função).
- [ ] **Passo 3:** Corrigir o que faltar.
- [ ] **Passo 4: Roteiro no navegador** com o backend rodando (`mvn spring-boot:run`, perfil `dev`) e `VITE_API_MODE=http`: entrar como `admin@bicoja.dev`; conferir e aprovar `pendente@bicoja.dev`; decidir a denúncia de `suspenso@bicoja.dev`; ver um serviço concluído e o pagamento liberado com a comissão. Tirar capturas e relatar o que falhar.
- [ ] **Passo 5:** Commit `feat: connect backoffice to the real backend`.

# Backoffice do Bico Já

Painel web da equipe do Bico Já: conferir cadastros, analisar denúncias e contestações, suspender contas e acompanhar serviços, pagamentos e usuários.

React + Vite, JavaScript, React Router. Testes com Vitest e React Testing Library. O visual vem só do design system (`src/ds/ds.css`, copiado de `BicoLab/app-bicoja`).

## Rodar

```bash
npm install
```

```bash
npm run dev
```

O painel abre em `http://localhost:5173`. Com a API simulada, entre com `admin@bicoja.dev` e a senha `senha-demo-123`.

## Testes e build

```bash
npm test
```

```bash
npm run build
```

## Configuração

Copie `.env.example` para `.env.local` e ajuste:

| Variável | Valores | Padrão |
| --- | --- | --- |
| `VITE_API_MODE` | `mock` (dados em memória que seguem o contrato) ou `http` (o backend de verdade) | `mock` |
| `VITE_API_URL` | endereço da API | `http://localhost:8080/api` |

O contrato da API está em `BicoLab/backend`, arquivo `docs/API.md`. O plano de construção está em `docs/PLAN.md`.

## Pastas

- `src/ds/`: o `ds.css` do design system e os componentes React que usam as mesmas classes (modal, gaveta, avisos, chip, estado vazio). O `ds.js` não é usado.
- `src/layout/`: a casca do painel (menu lateral e topo).
- `src/pages/`: uma pasta por tela.
- `src/auth/`: a sessão do administrador (o token fica no `sessionStorage`) e a proteção das rotas.
- `src/api/`: o objeto `api`, com a implementação real (`httpApi`) e a simulada (`mockApi`).

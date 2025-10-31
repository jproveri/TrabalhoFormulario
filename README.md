# Sistema de Perguntas e Respostas

Backend em TypeScript (Express) com PostgreSQL em Docker e interface web estática.

João Pedro Roveri - 2510193
Enzo Tavares - 
Alexandre Facheris Rebello - 2506485

## Sumário
- Requisitos
- Execução rápida
- Estrutura do projeto
- Banco de dados (Docker)
- Backend (API)
- Frontend (interface)
- Rotas da API
- Fluxos de uso
- Desenvolvimento
- Notas e melhorias sugeridas

## Requisitos
- Node.js 18+
- Docker e Docker Compose
- Windows PowerShell (ou terminal similar)

## Execução rápida
1. Subir o Postgres em Docker:
   - PowerShell: `docker compose up -d`
   - Se a porta 5432 já estiver em uso, o compose já mapeia 5433:5432.
2. Configurar o ambiente Node:
   - `Copy-Item .env.example .env`
   - Abra `.env` e confirme: `PGPORT=5433` (se o compose estiver usando 5433). 
3. Instalar dependências: `npm install`
4. Rodar em desenvolvimento: `npm run dev`
5. Abrir o app: http://localhost:3000

## Estrutura do projeto
```
├── public/                  # Interface web
│   └── index.html
├── src/
│   ├── app.ts               # App Express
│   ├── db.ts                # Pool PG e helpers
│   └── routes/
│       ├── users.ts         # Usuários e ranking
│       ├── questions.ts     # Perguntas e respostas
│       └── attempts.ts      # Tentativas, respostas, pontuação
├── sql/
│   ├── 001_schema.sql       # Schema do banco
│   └── 002_seed.sql         # Dados iniciais
├── docker-compose.yml       # Postgres (porta do host 5433)
├── .env.example             # Variáveis de ambiente
├── package.json             # Scripts npm
├── tsconfig.json            # TypeScript config
└── README.md                # Este arquivo
```

## Banco de dados (Docker)
- Imagem: `postgres:16-alpine`
- Database: `quizdb`
- Usuário: `quizuser`
- Senha: `quizpass`
- Porta host: `5433` → container `5432`
- Scripts em `sql/` são aplicados automaticamente na primeira subida.

Comandos úteis:
- Subir: `docker compose up -d`
- Ver status: `docker ps`
- Logs: `docker logs -f quiz-postgres`
- Console psql no container: `docker exec -it quiz-postgres psql -U quizuser -d quizdb`

## Backend (API)
- Framework: Express 5
- Linguagem: TypeScript
- Banco: PostgreSQL via `pg`
- Config via `.env` (PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE)

Scripts npm:
- `npm run dev` → servidor com ts-node-dev
- `npm run build` → transpila para `dist/`
- `npm start` → roda `dist/app.js`

## Frontend (interface)
- SPA simples em `public/index.html` servida pelo Express.
- Abas:
  - Jogar: selecionar usuário, iniciar tentativa, responder perguntas, ver progresso e resultado automático.
  - Cadastro: criar usuários e perguntas (com alternativas e correta).
  - Consultar: ver tentativas por usuário e Ranking por média de acertos.
- UX:
  - Feedback imediato de certo/errado por alternativa.
  - Bloqueio de múltiplos cliques.
  - Barra de progresso e modal de resultado ao terminar.

## Rotas da API
- Saúde
  - GET `/health`
- Usuários
  - GET `/users` → lista
  - GET `/users/:id` → detalhe
  - GET `/users/ranking/top` → ranking por média de acertos
  - POST `/users` { name }
- Perguntas
  - GET `/questions` → lista com alternativas (sem flag de correta)
  - POST `/questions` { text, answers: [{ text, is_correct }] }
- Tentativas
  - POST `/attempts/start` { userId }
  - POST `/attempts/:attemptId/answer` { questionId, answerId } → retorna `{ ok, isCorrect }`
  - GET `/attempts/:attemptId/score` → `{ score, total }`
  - GET `/attempts/user/:userId` → histórico do usuário

## Fluxos de uso
1) Criar usuário → Criar perguntas → Jogar → Ver resultado automático.
2) Consultar histórico do usuário na aba Consultar e Ranking geral.

## Desenvolvimento
- Tipagem forte nos acessos ao DB (`QueryResultRow`).
- Pool PG configurado com timeouts e log de erros.
- Transações para respostas com upsert (garante 1 resposta por pergunta por tentativa).
- Schema com constraints e índices essenciais.

Qualquer dúvida para avaliação, rode os scripts “Execução rápida” e acesse http://localhost:3000.

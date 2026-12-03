# Sistema de Agendamento de Viagens Municipais

Sistema interno da Prefeitura Municipal para o agendamento de viagens e o controle de seus passageiros.
O acesso é restrito a uma ou duas contas de gestores com e-mails previamente autorizados; não existe cadastro público.

> **Estado atual:** somente o ambiente está configurado (infraestrutura, arquitetura e comunicação frontend ↔ backend).
> Nenhuma funcionalidade de negócio ou autenticação foi implementada ainda.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8, React Router 8, CSS Modules |
| Backend | Node.js, TypeScript 6, NestJS 12 (ESM) com Fastify, REST, class-validator/class-transformer, Swagger (OpenAPI), Pino (nestjs-pino) |
| Banco de dados | PostgreSQL 18, Prisma ORM 7 (driver adapter `@prisma/adapter-pg`), Prisma Migrate |
| Filas | Redis 8, BullMQ 6 (`@nestjs/bullmq`) |
| Segurança | Helmet, rate limiting (`@nestjs/throttler`), CORS restrito; Argon2id (`argon2`) e JWT (`@nestjs/jwt`) instalados para a autenticação |
| Testes | Jest 30 + ts-jest (unitários e e2e) |
| Ferramentas | Docker Compose, ESLint 10 (typescript-eslint), Prettier, validação de variáveis de ambiente |

## Estrutura de pastas

```
gestao-de-viagens/
├── docker-compose.yml        # PostgreSQL + Redis
├── .env.example              # credenciais usadas pelo docker compose
├── backend/
│   ├── prisma/
│   │   └── schema.prisma     # sem models ainda (Usuario, Viagem, Passageiro virão depois)
│   ├── prisma.config.ts      # config do Prisma 7 (URL do banco, migrations)
│   ├── src/
│   │   ├── main.ts           # bootstrap com Fastify
│   │   ├── app.module.ts     # módulo raiz: config, logs, rate limit, banco, Redis
│   │   ├── app.setup.ts      # prefixo /api, Helmet, CORS, ValidationPipe, Swagger
│   │   ├── config/           # validação das variáveis de ambiente
│   │   ├── common/filters/   # filtro global de exceções
│   │   ├── database/         # PrismaService (global)
│   │   ├── redis/            # cliente Redis + conexão padrão do BullMQ
│   │   ├── modules/          # módulos de domínio (hoje: health)
│   │   └── generated/        # Prisma Client gerado (não versionado)
│   └── test/                 # testes e2e
└── frontend/
    └── src/
        ├── main.tsx
        ├── routes/           # definição das rotas (React Router)
        ├── components/       # componentes reutilizáveis (AppLayout)
        ├── pages/            # páginas (uma pasta por página, com seu .module.css)
        ├── services/         # cliente HTTP central (api.ts) e chamadas por recurso
        └── styles/           # CSS global e variáveis de tema
```

Pastas como `guards/`, `decorators/`, `interceptors/` (backend) e `hooks/`, `types/`, `utils/` (frontend) serão criadas quando tiverem conteúdo.
No backend, guards e decorators de autenticação ficarão no próprio módulo `modules/auth/`, como recomenda o NestJS.

## Pré-requisitos

- **Node.js 24.9+** (Node 24 LTS; com nvm-windows: `nvm install 24.23.0` e `nvm use 24.23.0`). Veja [Testes](#testes) para o motivo.
- npm 11+ (vem com o Node 24)
- Docker Desktop (ou Docker Engine) com Docker Compose v2
- Git

## Instalação

```powershell
cd backend;  npm install; cd ..
cd frontend; npm install; cd ..
```

O npm 11 só executa scripts de instalação de pacotes liberados no campo `allowScripts` do `package.json`.
No backend estão liberados `argon2`, `prisma`, `@prisma/engines`, `msgpackr-extract` e `@parcel/watcher`, todos necessários.
O `@scarf/scarf` (telemetria de downloads trazida pela Swagger UI) está negado.
Ao atualizar algum desses pacotes, revise com `npm install-scripts ls`.

## Configuração do `.env`

Há três arquivos de exemplo. Copie cada um e **troque as senhas**:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

- `.env` (raiz): usuário/senha/banco do PostgreSQL e senha do Redis usados pelo Docker Compose.
- `backend/.env`: `DATABASE_URL` e `REDIS_PASSWORD` precisam bater com o `.env` da raiz. `JWT_SECRET` é obrigatório (mínimo de 32 caracteres). Para gerar um:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
  ```
- `frontend/.env`: `VITE_API_URL` (padrão `http://localhost:3000/api`). Tudo que começa com `VITE_` vai para o navegador, então nunca coloque segredos aqui.

O backend valida as variáveis na inicialização e não sobe se alguma estiver ausente ou inválida.

## Docker (PostgreSQL e Redis)

```powershell
docker compose up -d --wait   # sobe e aguarda os healthchecks
docker compose ps             # status
docker compose down           # para (os dados ficam nos volumes)
docker compose down -v        # para e APAGA os dados
```

As portas ficam expostas apenas em `127.0.0.1` (5432 e 6379). O Redis exige senha e usa AOF + `noeviction`, como o BullMQ requer.

## Banco de dados e migrations

```powershell
cd backend
npm run prisma:generate   # gera o Prisma Client em src/generated/prisma
npm run prisma:migrate    # cria/aplica migrations em desenvolvimento (prisma migrate dev)
npm run prisma:deploy     # aplica migrations existentes (produção/CI)
npm run prisma:studio     # interface visual do banco
```

Rode `prisma:generate` depois de cada `npm install` e de cada alteração no `schema.prisma`.

## Iniciar o backend

```powershell
cd backend
npm run start:dev
```

- API: http://localhost:3000/api
- Health check: http://localhost:3000/api/health (verifica PostgreSQL e Redis, retorna 503 se algum estiver fora)
- **Swagger:** http://localhost:3000/api/docs (JSON em `/api/docs-json`). Fica desativado com `NODE_ENV=production`.

## Iniciar o frontend

```powershell
cd frontend
npm run dev
```

Acesse http://localhost:5173. A página inicial mostra se a API está online.

## Scripts

### Backend (`backend/`)

| Comando | Descrição |
| --- | --- |
| `npm run start:dev` | Desenvolvimento com recarga automática |
| `npm run start:debug` | Desenvolvimento com debugger |
| `npm run build` | Compila para `dist/` |
| `npm run start:prod` | Executa o build (`node dist/main.js`) |
| `npm run typecheck` | Checagem de tipos (`tsc --noEmit`) |
| `npm run lint` / `lint:fix` | ESLint (com regras type-aware) |
| `npm run format` / `format:check` | Prettier |
| `npm test` | Testes unitários (`src/**/*.spec.ts`) |
| `npm run test:cov` | Testes unitários com cobertura |
| `npm run test:e2e` | Testes e2e/integração (`test/*.e2e-spec.ts`, exigem Docker ativo) |
| `npm run prisma:generate` | Gera o Prisma Client |
| `npm run prisma:migrate` | `prisma migrate dev` |
| `npm run prisma:deploy` | `prisma migrate deploy` |

### Frontend (`frontend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Vite) |
| `npm run build` | Checagem de tipos + build de produção |
| `npm run preview` | Serve o build localmente |
| `npm run typecheck` | Checagem de tipos (`tsc -b`) |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |

## Testes

- **Unitários:** ficam ao lado do código (`*.spec.ts`).
- **e2e / integração:** em `backend/test/`, sobem o `AppModule` completo contra o PostgreSQL e o Redis reais (via `app.inject` do Fastify).

O NestJS 12 é distribuído só como ESM, por isso o Jest roda em modo ESM (`--experimental-vm-modules`).
Alguns pacotes CommonJS do ecossistema (ex.: `@nestjs/throttler`) fazem `require()` de pacotes ESM, e o Jest só suporta isso no **Node 24.9+**.
Por isso o projeto exige Node 24. O arquivo `backend/test/setup-e2e.ts` pré-carrega o núcleo do Nest para evitar um erro de "require cycle" no Jest; mantenha-o na configuração do e2e.

## Segurança: decisões e próximos passos

- **Senhas:** hash com Argon2id (pacote `argon2`, já instalado).
- **JWT:** `@nestjs/jwt` instalado; `JWT_SECRET` e `JWT_EXPIRES_IN` já são validados no `.env`.
- **CSRF:** a proteção só se aplica se o token for enviado em cookie. Se o JWT for enviado no header `Authorization: Bearer`, CSRF não se aplica. Se for decidido usar cookie `httpOnly`, adicionar `@fastify/cookie` + `@fastify/csrf-protection`.
- **Logs:** os headers `Authorization` e `Cookie` são mascarados nos logs do Pino.
- **Rate limiting:** global (padrão de 100 req/min por IP), configurável por `THROTTLE_TTL_MS`/`THROTTLE_LIMIT`. Armazenamento em memória: com mais de uma instância da API, trocar para storage em Redis.

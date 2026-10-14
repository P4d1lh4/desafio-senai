# Passe

Sistema de uma liga de futebol com jogadores, clubes, mercado de transferências, escalação, partidas e classificação. A API REST fica em `backend/` (NestJS, Prisma e PostgreSQL) e a interface fica em `frontend/` (React com Vite).

## Pré-requisitos

Para executar a aplicação, você precisa só do Docker:

- Docker Engine 24 ou superior, com o Docker Compose v2 (comando `docker compose`).

O banco, a API e a interface rodam em contêineres construídos a partir de imagens públicas (`postgres:17`, `node:22-bookworm-slim`, `node:22-alpine` e `nginx:1.27-alpine`). Você não precisa instalar o PostgreSQL nem o Node.js para executar a aplicação.

Para rodar os testes, o lint e a verificação da formatação, e para executar a API e a interface sem Docker, você também precisa de:

- Node.js 22, versão 22.13 ou superior, com o npm que acompanha essa versão (npm 10 ou superior).

O ESLint 10 e o jsdom 29 do frontend exigem o Node.js 22.13 ou superior.

## Banco de dados

O banco é o PostgreSQL 17 do serviço `db` do `docker-compose.yml`. As migrations do Prisma, versionadas em `backend/prisma/migrations/`, criam as tabelas. O contêiner da API aplica as migrations ao iniciar (`prisma migrate deploy`), antes de abrir a porta 3000.

O banco começa vazio, sem jogadores, clubes, transações nem partidas. O repositório não tem carga de dados de exemplo.

### Criar o banco

O comando que sobe a aplicação também cria o banco. Na raiz do repositório:

```bash
docker compose up -d --build --wait
```

### Recriar o banco do zero

Na raiz do repositório:

```bash
docker compose down -v
docker compose up -d --build --wait
```

O `docker compose down -v` para os contêineres e apaga o volume `passe_db-data`, onde ficam os dados. O segundo comando cria um banco vazio, e a API aplica as migrations de novo ao iniciar. Quando o comando termina, a aplicação está no ar.

### Recriar o banco na execução sem Docker

Este passo vale só para a execução sem Docker para API e interface, descrita na próxima seção. Com o contêiner `db` no ar e as dependências do backend instaladas, a partir da raiz do repositório, na pasta `backend`:

```bash
cd backend
npm run db:reset
cd ..
```

O script `db:reset` executa `prisma migrate reset --force`, que apaga o schema e aplica as migrations de novo, sem perguntas.

## Instalar e executar (Ubuntu 24.04)

### Com Docker

Na raiz do repositório:

```bash
cp .env.example .env
docker compose up -d --build --wait
```

O comando constrói as imagens da API e da interface, sobe o banco, a API e a interface e só termina quando os três estão prontos. Na primeira vez, ele baixa as imagens e as dependências do npm, o que leva alguns minutos.

- Origem da API: `http://localhost:3000`. Os endpoints ficam sob `/api/v1`.
- Interface: `http://localhost:5173`
- Documentação interativa da API (Swagger): `http://localhost:3000/api/docs`

Os arquivos de trava `backend/package-lock.json` e `frontend/package-lock.json` estão versionados, e os Dockerfiles instalam as dependências com `npm ci`.

### Sem Docker para API e interface

Este caminho é uma alternativa ao anterior. O banco continua no Docker, e a API e a interface rodam direto no Node.js 22.13 ou superior, nas mesmas portas 3000 e 5173. Se você subiu a aplicação pelo caminho com Docker, pare a API e a interface antes. Na raiz do repositório:

```bash
docker compose stop api web
```

Suba só o banco. Na raiz do repositório:

```bash
docker compose up -d --wait db
```

Instale e inicie a API. A partir da raiz do repositório, na pasta `backend`:

```bash
cd backend
cp .env.example .env
npm ci
npm run db:migrate
npm run start:dev
```

O `npm run start:dev` fica em execução, com a API em `http://localhost:3000`.

Em outro terminal, instale e inicie a interface. A partir da raiz do repositório, na pasta `frontend`:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

O `npm run dev` fica em execução, com a interface em `http://localhost:5173`.

## Variáveis de ambiente

Cada `.env.example` lista as variáveis de uma parte do projeto. A coluna "Padrão" traz o valor do `.env.example`.

### Raiz (`.env.example`, lido pelo `docker-compose.yml`)

Todas têm no `docker-compose.yml` o mesmo valor padrão do `.env.example`, então `docker compose up` funciona também sem o `.env`.

| Variável | O que faz | Padrão |
| --- | --- | --- |
| `POSTGRES_USER` | Usuário do PostgreSQL criado no contêiner `db`. Entra na `DATABASE_URL` da API. | `postgres` |
| `POSTGRES_PASSWORD` | Senha desse usuário. Entra na `DATABASE_URL` da API. | `postgres` |
| `POSTGRES_DB` | Nome do banco criado no contêiner `db`. Entra na `DATABASE_URL` da API. | `passe` |
| `DB_PORT` | Porta do host em que o banco fica acessível. Dentro do Compose, a API usa `db:5432`. | `5433` |
| `CORS_ORIGIN` | Única origem que o CORS da API aceita. | `http://localhost:5173` |
| `VITE_API_URL` | URL base da API, gravada no build da imagem da interface. | `http://localhost:3000/api/v1` |

O PostgreSQL só usa `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB` quando cria o volume. Para mudar esses valores depois, recrie o banco do zero.

### Backend (`backend/.env.example`)

A API lê o `backend/.env` na execução sem Docker. No Docker, o `docker-compose.yml` define essas variáveis no contêiner.

| Variável | O que faz | Padrão |
| --- | --- | --- |
| `DATABASE_URL` | URL de conexão do PostgreSQL usada pela API e pelo Prisma. Obrigatória. | `postgresql://postgres:postgres@localhost:5433/passe?schema=public` |
| `PORT` | Porta HTTP da API, inteiro de 1 a 65535. Sem ela, a API usa 3000. | `3000` |
| `CORS_ORIGIN` | Única origem que o CORS aceita, sem barra no final. O valor `*` é recusado. Obrigatória. | `http://localhost:5173` |

A API valida as três variáveis ao iniciar e não sobe se alguma for inválida.

### Frontend (`frontend/.env.example`)

| Variável | O que faz | Padrão |
| --- | --- | --- |
| `VITE_API_URL` | URL base da API, com `/api/v1`, usada pelo navegador. O Vite lê o valor no `npm run dev` e no `npm run build`. Sem ela, a interface usa `http://localhost:3000/api/v1`. | `http://localhost:3000/api/v1` |

## Estrutura de pastas e bibliotecas

```text
.
├── backend/                 API REST (NestJS)
│   ├── prisma/              schema.prisma e migrations
│   ├── src/
│   │   ├── config/          validação das variáveis de ambiente
│   │   ├── http/            filtro de erros, parser de JSON e log das requisições
│   │   └── prisma/          PrismaService
│   ├── test/                testes e2e
│   └── Dockerfile
├── frontend/                interface (React com Vite)
│   ├── src/
│   │   ├── api/             cliente HTTP da API
│   │   ├── components/      layout da aplicação
│   │   └── pages/           telas
│   ├── Dockerfile
│   └── nginx.conf           servidor da interface na imagem
├── docker-compose.yml       banco, API e interface
└── .env.example             variáveis lidas pelo docker-compose.yml
```

### Bibliotecas do backend

| Biblioteca | Tipo | Motivo |
| --- | --- | --- |
| `@nestjs/common` | dependência | NestJS (stack obrigatória): módulos, decorators, exceções HTTP e o `Logger`. |
| `@nestjs/core` | dependência | NestJS: cria a aplicação e faz a injeção de dependências. |
| `@nestjs/platform-express` | dependência | Servidor HTTP do NestJS, sobre o Express. |
| `@nestjs/config` | dependência | Lê as variáveis de ambiente e o `.env` e chama a validação na inicialização. |
| `@nestjs/swagger` | dependência | Gera a documentação OpenAPI servida em `/api/docs`. |
| `@prisma/client` | dependência | Cliente do Prisma, o ORM que a API usa para acessar o PostgreSQL. |
| `prisma` | dependência | CLI do Prisma, que gera o cliente e aplica as migrations. Fica nas dependências de produção porque o contêiner da API executa `prisma migrate deploy` ao iniciar. |
| `reflect-metadata` | dependência | Metadados dos decorators, exigidos pela injeção de dependências do NestJS. |
| `rxjs` | dependência | Dependência exigida pelo NestJS. |
| `zod` | dependência | Valida `DATABASE_URL`, `PORT` e `CORS_ORIGIN` na inicialização, com mensagens em português. |
| `@nestjs/cli` | desenvolvimento | Compila a API (`nest build`) e a executa em modo de desenvolvimento (`nest start --watch`). |
| `@nestjs/testing` | desenvolvimento | Monta o módulo da aplicação nos testes. |
| `jest` | desenvolvimento | Executa os testes (`npm test`). |
| `ts-jest` | desenvolvimento | Permite ao Jest executar testes escritos em TypeScript. |
| `supertest` | desenvolvimento | Envia requisições HTTP à aplicação nos testes e2e. |
| `typescript` | desenvolvimento | Compilador TypeScript. |
| `eslint` | desenvolvimento | Lint (`npm run lint`). |
| `@eslint/js` | desenvolvimento | Regras recomendadas do ESLint. |
| `typescript-eslint` | desenvolvimento | Regras do ESLint para TypeScript, com checagem de tipos. |
| `eslint-config-prettier` | desenvolvimento | Desliga as regras do ESLint que conflitam com o Prettier. |
| `prettier` | desenvolvimento | Formatação do código (`npm run format` e `npm run format:check`). |
| `@types/express` | desenvolvimento | Tipos do Express, usados no filtro de erros e no log das requisições. |
| `@types/jest` | desenvolvimento | Tipos do Jest. |
| `@types/node` | desenvolvimento | Tipos do Node.js. |
| `@types/supertest` | desenvolvimento | Tipos do supertest. |

### Bibliotecas do frontend

| Biblioteca | Tipo | Motivo |
| --- | --- | --- |
| `react` | dependência | React (stack obrigatória). |
| `react-dom` | dependência | Renderiza o React no navegador. |
| `react-router` | dependência | Rotas da interface, no modo biblioteca (`BrowserRouter` e `Routes`). |
| `@tanstack/react-query` | dependência | Busca e cache dos dados da API, com estados de carregamento e de erro. O `QueryClientProvider` está configurado em `src/main.tsx`. |
| `vite` | desenvolvimento | Servidor de desenvolvimento e build da interface. |
| `@vitejs/plugin-react` | desenvolvimento | Suporte ao React no Vite (JSX e atualização sem recarregar a página). |
| `typescript` | desenvolvimento | Compilador TypeScript, usado no build (`tsc -b`). |
| `tailwindcss` | desenvolvimento | Estilos com classes utilitárias. |
| `@tailwindcss/vite` | desenvolvimento | Integra o Tailwind CSS ao build do Vite. |
| `vitest` | desenvolvimento | Executa os testes (`npm test`). |
| `jsdom` | desenvolvimento | DOM simulado para os testes de componente no Vitest. |
| `@testing-library/react` | desenvolvimento | Renderiza componentes nos testes e busca elementos como o usuário os vê. |
| `@testing-library/dom` | desenvolvimento | Dependência exigida pelo `@testing-library/react`. |
| `@testing-library/jest-dom` | desenvolvimento | Asserções sobre o DOM nos testes, como `toBeInTheDocument`. |
| `eslint` | desenvolvimento | Lint (`npm run lint`). |
| `@eslint/js` | desenvolvimento | Regras recomendadas do ESLint. |
| `typescript-eslint` | desenvolvimento | Regras do ESLint para TypeScript. |
| `eslint-plugin-react-hooks` | desenvolvimento | Regras de uso dos hooks do React. |
| `eslint-plugin-react-refresh` | desenvolvimento | Avisa quando um módulo impede a atualização de componentes sem recarregar a página. |
| `eslint-config-prettier` | desenvolvimento | Desliga as regras do ESLint que conflitam com o Prettier. |
| `globals` | desenvolvimento | Variáveis globais do navegador para o ESLint. |
| `prettier` | desenvolvimento | Formatação do código (`npm run format` e `npm run format:check`). |
| `@types/node` | desenvolvimento | Tipos do Node.js, usados no `vite.config.ts`. |
| `@types/react` | desenvolvimento | Tipos do React. |
| `@types/react-dom` | desenvolvimento | Tipos do React DOM. |

## Testes, lint e formatação

Cada bloco começa e termina na raiz do repositório. Os testes terminam sozinhos, sem modo de observação, e não precisam do banco nem do `.env`. O `npm run format:check` só verifica a formatação e não altera arquivos.

Backend, na pasta `backend`:

```bash
cd backend
npm ci
npm test
npm run lint
npm run format:check
cd ..
```

Frontend, na pasta `frontend`:

```bash
cd frontend
npm ci
npm test
npm run lint
npm run format:check
cd ..
```

### Log das requisições

A API escreve uma linha por requisição na saída, com data, hora, método, caminho e status. O `Logger` do NestJS gera a linha quando a resposta termina, inclusive em erros. Para ver as linhas da API no Docker, na raiz do repositório:

```bash
docker compose logs api
```

Exemplo de linha:

```text
[Nest] 1  - 10/14/2026, 1:30:18 PM     LOG [HTTP] GET /api/v1/jogadores 404
```

## Decisões e premissas

- **Nome do clube único (RN10).** A tabela `clubes` tem a coluna `nome_normalizado VARCHAR(120)` com restrição UNIQUE. Ela guarda o nome depois da regra V4 e em minúsculas, com os acentos preservados. Assim, "Águias FC" e "águias fc" colidem no banco, e "Aguias FC" não colide. O tamanho é 120, o dobro dos 60 caracteres de `nome`, porque a conversão para minúsculas pode aumentar o texto. O "İ" (I com ponto), por exemplo, vira dois caracteres, um "i" e um ponto combinante.
- **Datas.** As colunas de data e hora são `timestamptz` e guardam o instante absoluto. Nas respostas, a API escreve as datas sempre com o deslocamento `-03:00`, o horário de Brasília da RN01.
- **Porta do banco.** O banco fica na porta 5433 do host para não conflitar com um PostgreSQL instalado na máquina, que costuma usar a 5432. Dentro do Compose, a API usa `db:5432`. A variável `DB_PORT` muda a porta do host.
- **Erros em JSON.** Toda resposta de erro tem o corpo `{ "message": "..." }`, inclusive rota inexistente (404), JSON malformado (400) e erro inesperado (500). No 500, a mensagem é genérica e a resposta não traz stack trace. O filtro fica em `backend/src/http/http-error.filter.ts`.
- **CORS.** A API só libera a origem definida em `CORS_ORIGIN`. Um pedido de outra origem não recebe o cabeçalho `Access-Control-Allow-Origin`.
- **Migrations na inicialização.** O contêiner da API executa `prisma migrate deploy` antes de iniciar o servidor. Subir a aplicação cria o banco ou aplica as migrations que faltam.
- **Interface sem proxy.** O navegador chama a API direto, na URL de `VITE_API_URL`. Por isso a API libera o CORS para `http://localhost:5173`. Na imagem Docker, o valor entra no build da interface.
- **Rotas da interface no nginx.** Na imagem Docker, o nginx devolve o `index.html` para qualquer caminho sem arquivo. Assim, um endereço como `http://localhost:5173/clubes` abre direto no navegador.

## Funcionalidades não implementadas

Nesta etapa, o repositório tem a infraestrutura: a API com o contrato de erro, o schema do banco com as 7 tabelas e a estrutura da interface com a navegação entre as seções. As funcionalidades de negócio ainda estão em desenvolvimento: jogadores, clubes, mercado, histórico de transações, escalação, partidas e classificação. Os endpoints dessas funcionalidades ainda não existem, e a API responde 404 a eles.

## Uso de inteligência artificial

Usei o Claude Code, da Anthropic, pelo aplicativo Claude para desktop.

Usei a ferramenta nestes pontos:

- Na leitura do enunciado e dos critérios de avaliação.
- Na geração da estrutura inicial do repositório: a organização do backend e do frontend, a configuração do NestJS e do Prisma, o schema das 7 tabelas e a migration inicial, o tratamento central de erros, a configuração do Vite com React e Tailwind CSS, os testes iniciais, os Dockerfiles, o `docker-compose.yml` e este README.

Usei a ferramenta para acelerar a montagem inicial e para conferir o enunciado regra por regra. Revisei cada parte gerada e conferi o resultado rodando o build, os testes, o lint e a aplicação no Docker.

O que aceitei, alterei ou descartei:

- Aceitei a estrutura gerada, com as mudanças abaixo.
- Alterei o tipo do commit do Dockerfile do backend de `build` para `chore`.
- Descartei o oxlint que vem no template do Vite e usei o ESLint com o typescript-eslint e as regras de hooks do React.
- Coloquei o banco na porta 5433 do host porque a 5432 já estava ocupada por um PostgreSQL instalado na minha máquina.

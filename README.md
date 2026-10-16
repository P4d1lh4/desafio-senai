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

O roteiro de testes da API não usa o `.env`. Ele lê só a variável opcional `API_URL`, descrita em "Roteiro de testes da API (opcional)".

### Frontend (`frontend/.env.example`)

| Variável | O que faz | Padrão |
| --- | --- | --- |
| `VITE_API_URL` | URL base da API, com `/api/v1`, usada pelo navegador. O Vite lê o valor no `npm run dev` e no `npm run build`. Sem ela, a interface usa `http://localhost:3000/api/v1`. | `http://localhost:3000/api/v1` |

## Estrutura de pastas e bibliotecas

```text
.
├── backend/                     API REST (NestJS)
│   ├── prisma/                  schema.prisma e migrations
│   ├── src/
│   │   ├── domain/              regras de negócio sem banco nem HTTP: valores, mercado, partida, classificação, textos e datas
│   │   ├── http/                pipes de validação, ids da URL, leitura do corpo JSON, filtro de erros, log e Swagger
│   │   ├── players/             endpoints de jogadores: controller, serviço, schemas Zod e formato da resposta
│   │   ├── clubs/               endpoints de clubes, com elenco, contratos, valor do elenco e patrimônio
│   │   ├── market/              compra, venda, histórico de transações e exportação CSV
│   │   ├── league/              escalação, partidas e classificação
│   │   ├── prisma/              PrismaService, conversão entre colunas e centavos e tradução de UNIQUE violada em 409
│   │   └── config/              validação das variáveis de ambiente
│   ├── test/                    testes e2e do contrato HTTP, sem banco
│   │   └── api/                 roteiro de testes caixa-preta da API, por etapa funcional
│   └── Dockerfile
├── frontend/                    interface (React com Vite)
│   ├── src/
│   │   ├── api/                 cliente HTTP, tipos da API e hooks do TanStack Query
│   │   ├── components/          componentes compartilhados: layout, tabela, campos de formulário, diálogos, alertas e paginação
│   │   ├── pages/               telas de jogadores, clubes, página do clube, partidas e classificação
│   │   │   ├── players/         diálogos de cadastro, edição, condição, compra e exclusão, filtros e schemas dos formulários
│   │   │   ├── clubs/           cadastro de clube
│   │   │   ├── club/            abas da página do clube: elenco com venda, histórico de transações e escalação
│   │   │   └── matches/         nova partida, resultado com os duelos e histórico de partidas
│   │   ├── test/                apoio aos testes de componente: dados de exemplo e render com os providers
│   │   ├── config.ts            URL base da API, lida de VITE_API_URL
│   │   ├── format.ts            moedas e datas no padrão brasileiro e data digitada com -03:00
│   │   └── validation.ts        regras de validação reaproveitadas pelos formulários
│   ├── Dockerfile
│   └── nginx.conf               servidor da interface na imagem
├── docker-compose.yml           banco, API e interface
└── .env.example                 variáveis lidas pelo docker-compose.yml
```

### Bibliotecas do backend

| Biblioteca | Tipo | Motivo |
| --- | --- | --- |
| `@nestjs/common` | dependência | NestJS (stack obrigatória): módulos, decorators, pipes, exceções HTTP e o `Logger`. |
| `@nestjs/core` | dependência | NestJS: cria a aplicação e faz a injeção de dependências. |
| `@nestjs/platform-express` | dependência | Servidor HTTP do NestJS, sobre o Express. O parser de JSON do Express lê o corpo dos pedidos. |
| `@nestjs/config` | dependência | Lê as variáveis de ambiente e o `.env` e chama a validação na inicialização. |
| `@nestjs/swagger` | dependência | Gera a documentação OpenAPI servida em `/api/docs`. |
| `@prisma/client` | dependência | Cliente do Prisma, o ORM que a API usa para acessar o PostgreSQL. |
| `prisma` | dependência | CLI do Prisma, que gera o cliente e aplica as migrations. Fica nas dependências de produção porque o contêiner da API executa `prisma migrate deploy` ao iniciar. |
| `reflect-metadata` | dependência | Metadados dos decorators, exigidos pela injeção de dependências do NestJS. |
| `rxjs` | dependência | Dependência exigida pelo NestJS. |
| `zod` | dependência | Valida as variáveis de ambiente na inicialização e, por pipes, todo corpo de requisição e toda query string, com mensagens em português. Os mesmos schemas descrevem os corpos e os query params no Swagger. |
| `@nestjs/cli` | desenvolvimento | Compila a API (`nest build`) e a executa em modo de desenvolvimento (`nest start --watch`). |
| `@nestjs/testing` | desenvolvimento | Monta o módulo da aplicação nos testes e2e, com o `PrismaService` substituído. |
| `jest` | desenvolvimento | Executa os testes (`npm test`) e o roteiro de testes da API (`npm run test:api`). |
| `ts-jest` | desenvolvimento | Permite ao Jest executar testes escritos em TypeScript. |
| `supertest` | desenvolvimento | Envia requisições HTTP à aplicação nos testes e2e. |
| `typescript` | desenvolvimento | Compilador TypeScript. |
| `eslint` | desenvolvimento | Lint (`npm run lint`). |
| `@eslint/js` | desenvolvimento | Regras recomendadas do ESLint. |
| `typescript-eslint` | desenvolvimento | Regras do ESLint para TypeScript, com checagem de tipos. |
| `eslint-config-prettier` | desenvolvimento | Desliga as regras do ESLint que conflitam com o Prettier. |
| `prettier` | desenvolvimento | Formatação do código (`npm run format` e `npm run format:check`). |
| `@types/express` | desenvolvimento | Tipos do Express, usados no filtro de erros, no log das requisições, na leitura do corpo e na resposta CSV. |
| `@types/jest` | desenvolvimento | Tipos do Jest. |
| `@types/node` | desenvolvimento | Tipos do Node.js. |
| `@types/supertest` | desenvolvimento | Tipos do supertest. |

### Bibliotecas do frontend

| Biblioteca | Tipo | Motivo |
| --- | --- | --- |
| `react` | dependência | React (stack obrigatória). |
| `react-dom` | dependência | Renderiza o React no navegador. |
| `react-router` | dependência | Rotas da interface, no modo biblioteca (`BrowserRouter` e `Routes`). |
| `@tanstack/react-query` | dependência | Busca e cache dos dados da API, com estados de carregamento e de erro. Depois de cada ação, invalida as consultas afetadas, e a tela mostra os dados novos sem recarregar a página. O `QueryClient` fica em `src/api/queryClient.ts`. |
| `react-hook-form` | dependência | Estado e envio dos formulários, com a mensagem de erro junto a cada campo. |
| `zod` | dependência | Schemas que validam os formulários e os filtros antes do envio: campos obrigatórios, tamanho dos textos e faixas numéricas. |
| `@hookform/resolvers` | dependência | Liga os schemas do Zod ao React Hook Form (`zodResolver`). |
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

### Roteiro de testes da API (opcional)

A pasta `backend/test/api` tem um roteiro de testes caixa-preta da API, organizado pelas etapas funcionais: jogadores, clubes, compra, venda, clubes com elenco, histórico e liga. O roteiro envia pedidos HTTP à aplicação já no ar e precisa do banco vazio, porque confere, por exemplo, o limite de 20 clubes.

O `npm test` continua sendo a suíte sem banco e não executa o roteiro.

Recrie o banco e suba a aplicação. Na raiz do repositório:

```bash
docker compose down -v
docker compose up -d --build --wait
```

Execute o roteiro. A partir da raiz do repositório, na pasta `backend`:

```bash
cd backend
npm ci
npm run test:api
cd ..
```

O roteiro chama a API em `http://localhost:3000/api/v1`. Para usar outro endereço, defina a variável `API_URL` com a URL base da API, já com `/api/v1`. A execução leva de 2 a 3 minutos, porque inclui uma espera de até 2 minutos para a fidelidade de um contrato vencer.

O roteiro grava jogadores, clubes, transações e partidas. Para voltar ao banco vazio, recrie o banco do zero.

### Log das requisições

A API escreve uma linha por requisição na saída, com data, hora, método, caminho e status. O `Logger` do NestJS gera a linha quando a resposta termina, inclusive em erros. Para ver as linhas da API no Docker, na raiz do repositório:

```bash
docker compose logs api
```

Exemplo de linha:

```text
[Nest] 1  - 10/14/2026, 1:30:18 PM     LOG [HTTP] GET /api/v1/players 200
```

## Decisões e premissas

Backend:

- **Dinheiro em centavos inteiros.** A API faz todas as contas em centavos inteiros (`backend/src/domain/money.ts`). A taxa, a multa e a comissão usam percentuais inteiros. O valor de mercado usa décimos de ponto percentual (por mil), porque a agilidade alta divide o desconto pela metade e gera 7,5%. Cada resultado final passa por um único arredondamento, com o meio para longe do zero. O banco guarda os valores em colunas DECIMAL, e as respostas trazem números JSON.
- **Ordem alfabética no domínio.** A comparação de nomes fica em `backend/src/domain/text.ts`, e não na collation do banco nem no `localeCompare`. O nome passa para minúsculas, é decomposto na forma NFD e perde os caracteres da categoria Unicode Mn. Depois, a comparação segue os pontos de código, e o empate fica com o id crescente.
- **Listagem de jogadores no serviço.** O valor de mercado não fica gravado. A API o calcula em cada consulta, com uma única função de domínio (`calculateMarketValue`). Por isso, o `GET /players` busca no banco os jogadores não excluídos, já filtrados por posição, condição, clube e idade. Depois, o serviço calcula o valor de mercado, aplica a busca e a faixa de valor, ordena e pagina (`backend/src/domain/player-listing.ts`).
- **Palavras do nome.** Só conta como palavra a parte entre espaços que tem pelo menos uma letra. Uma parte sem letra, feita de caracteres aceitos, não conta como palavra e não causa recusa. Assim, `Gama - SC` tem 2 palavras.
- **Ids inválidos.** Um id na URL que não é inteiro positivo sem zeros à esquerda, que passa de 2.147.483.647 ou que tem codificação percentual malformada (como `%E0`) responde 404. Um id no corpo ou na query acima desse limite responde 400.
- **Corpo dos pedidos.** Nos pedidos sem corpo (consultas, exclusão e venda), a API ignora o corpo enviado, mesmo que ele não seja JSON válido. Nas rotas que leem o corpo, JSON malformado responde 400 (`backend/src/http/json-body.ts`).
- **Mensagem das recusas 400.** A recusa por validação junta todos os problemas do pedido numa única `message`, separados por `;`. Quando o problema é de um campo, a mensagem dele começa pelo nome do campo. As mensagens ficam em português, inclusive as mensagens padrão do Zod, pelo idioma `pt-BR`.
- **Cadastro de clube simultâneo.** O cadastro roda numa transação que começa com um advisory lock do PostgreSQL (`pg_advisory_xact_lock`). Assim, o limite de 20 clubes e a unicidade do nome e da sigla valem também com pedidos simultâneos. Se o banco recusar uma linha repetida pela restrição UNIQUE, a API responde 409 (`backend/src/prisma/unique-violation.ts`).
- **Transações do banco.** Cada uma destas operações roda numa transação do banco: a compra, a venda, a edição, a exclusão, a partida com os 6 duelos, a escalação e a alteração de condição, que retira da escalação o jogador que passa a `DOENTE`.
- **Compra e venda simultâneas.** Na compra e na venda, o UPDATE do jogador confere que ele continua livre ou no mesmo clube, e o UPDATE do caixa confere que o valor não mudou desde a leitura. Se outro pedido mudou um deles antes, a API responde 409 e desfaz a transação (`backend/src/market/market.service.ts`).
- **Edição, condição, exclusão e escalação simultâneas.** Essas operações travam as linhas dos jogadores com `SELECT ... FOR NO KEY UPDATE` antes de ler e validar. Assim, duas edições ao mesmo tempo não diminuem a idade, e `DOENTE` não passa direto para `APTO`. A escalação não grava um titular que acabou de ficar `DOENTE` ou de ser vendido, e a segunda de duas exclusões responde 404. Toda operação trava os jogadores antes do clube, em ordem crescente de id, para não haver deadlock (`backend/src/players/player.record.ts`). A partida roda em `REPEATABLE READ` e lê os dois clubes e as escalações no mesmo instante (`backend/src/league/matches.service.ts`).
- **Um instante por operação.** Cada operação lê o relógio do servidor uma vez e usa esse instante em todas as regras dela. Na compra, o mesmo instante confere a janela da fidelidade e grava o início do contrato e a data da transação.
- **Dados do momento.** A transação grava o nome do jogador. Cada duelo grava o nome, a posição, a condição e o valor do atributo dos dois jogadores. Assim, os históricos mostram o jogador como estava na operação, mesmo depois de uma edição ou da exclusão.
- **Nome literal no CSV (RN18).** A exportação segue a RN18 byte a byte. A coluna `jogador` traz o nome gravado na transação sem alteração, entre aspas só quando ele tem `;` ou `"`. Por isso, a exportação não acrescenta prefixo aos nomes que começam com `=`, `+`, `-` ou `@`. Quem abrir o arquivo numa planilha deve importá-lo como texto.
- **Campos adicionais do jogador.** Todo objeto de jogador traz também `club_name` e `club_acronym`, com o nome e a sigla do clube, ou `null` no jogador livre.
- **Nome do clube único (RN10).** A tabela `clubes` tem a coluna `nome_normalizado VARCHAR(120)` com restrição UNIQUE. Ela guarda o nome depois da regra V4 e em minúsculas, com os acentos preservados. Assim, "Águias FC" e "águias fc" colidem no banco, e "Aguias FC" não colide. O tamanho é 120, o dobro dos 60 caracteres de `nome`, porque a conversão para minúsculas pode aumentar o texto. O "İ" (I com ponto), por exemplo, vira dois caracteres, um "i" e um ponto combinante.
- **Datas.** As colunas de data e hora são `timestamptz` e guardam o instante absoluto. Nas respostas, a API escreve as datas sempre com o deslocamento `-03:00`, o horário de Brasília da RN01.
- **Erros em JSON.** Toda resposta de erro tem o corpo `{ "message": "..." }`, inclusive rota inexistente (404), JSON malformado (400) e erro inesperado (500). No 500, a mensagem é genérica e a resposta não traz stack trace. O filtro fica em `backend/src/http/http-error.filter.ts`.
- **CORS.** A API só libera a origem definida em `CORS_ORIGIN`. Um pedido de outra origem não recebe o cabeçalho `Access-Control-Allow-Origin`.
- **Migrations na inicialização.** O contêiner da API executa `prisma migrate deploy` antes de iniciar o servidor. Subir a aplicação cria o banco ou aplica as migrations que faltam.
- **Porta do banco.** O banco fica na porta 5433 do host para não conflitar com um PostgreSQL instalado na máquina, que costuma usar a 5432. Dentro do Compose, a API usa `db:5432`. A variável `DB_PORT` muda a porta do host.

Frontend:

- **Valores e ordem da API.** A interface mostra os valores e a ordem que a API devolve. Ela não recalcula valores e não reordena listas. A única conta é valor + taxa, para mostrar o custo total da compra.
- **Novas tentativas só em falha de rede.** Quando um pedido de consulta não chega à API, a interface tenta mais uma vez. Uma recusa 4xx ou um erro 5xx aparece na hora, sem nova tentativa (`frontend/src/api/queryClient.ts`).
- **Clique duplo.** Enquanto uma ação está pendente, um novo clique não envia outro pedido (`frontend/src/api/useApiMutation.ts`).
- **Datas no horário de Brasília.** A interface lê a data e a hora digitadas como horário de Brasília e acrescenta `-03:00` antes de enviar. Para mostrar uma data, ela usa o texto da API, sem converter para o fuso do navegador (`frontend/src/format.ts`).
- **Recusas impedidas na tela.** Nos filtros de jogadores, a tela não deixa combinar "só livres" com um clube. A edição não deixa mudar a posição de jogador com clube nem diminuir a idade. A alteração de condição recusa, antes de enviar, a passagem direta de `DOENTE` para `APTO`. Na escalação, cada vaga só oferece jogadores do elenco com a posição da vaga e fora de `DOENTE`.
- **Interface sem proxy.** O navegador chama a API direto, na URL de `VITE_API_URL`. Por isso a API libera o CORS para `http://localhost:5173`. Na imagem Docker, o valor entra no build da interface.
- **Rotas da interface no nginx.** Na imagem Docker, o nginx devolve o `index.html` para qualquer caminho sem arquivo. Assim, um endereço como `http://localhost:5173/clubes` abre direto no navegador.

## Funcionalidades não implementadas

Nenhuma. O backend e o frontend implementam todas as funcionalidades do enunciado.

## Uso de inteligência artificial

Usei duas ferramentas:

- o Claude Code, da Anthropic, pelo aplicativo Claude para desktop, em todo o trabalho;
- o Codex CLI, da OpenAI, só numa revisão do código, feita com o projeto já pronto.

Usei o Claude Code nestes pontos:

- Na análise do enunciado e dos critérios de avaliação.
- Na estrutura inicial do repositório: a organização do backend e do frontend, a configuração do NestJS, do Prisma e do Vite, o schema das 7 tabelas, os Dockerfiles e o `docker-compose.yml`.
- Na implementação do backend: as regras de domínio, a validação dos pedidos e os módulos de jogadores, clubes, mercado e liga.
- Na implementação do frontend: as telas, os componentes compartilhados e a camada de dados.
- Nos testes automatizados: os testes unitários montados a partir das tabelas de exemplo do enunciado e o roteiro de testes caixa-preta da API, escrito separado da implementação.
- Nas rodadas de revisão do código.
- Neste README.

Usei o Claude Code para acelerar a implementação e para conferir cada regra do enunciado com testes independentes. Ele escreveu o roteiro de testes da API a partir do enunciado, sem olhar a implementação. Ao rodar contra a API, as divergências que o roteiro encontrou estavam no próprio roteiro: expectativas que contradiziam o enunciado, corrigidas como descrito abaixo. As revisões de código também foram feitas com o Claude Code, em rodadas separadas da implementação, e cada etapa foi conferida rodando o build, os testes, o lint e a aplicação no Docker.

O Codex CLI leu o código e escreveu testes próprios numa pasta que não entra no repositório, sem alterar a implementação. Ele apontou três problemas. Conferi cada um no código antes de decidir, como descrito abaixo.

O que aceitei, alterei ou descartei:

- Aceitei o código gerado depois das revisões, com as mudanças abaixo.
- Corrigi três expectativas do roteiro de testes da API que contradiziam o enunciado:
  - a leitura de `GET /clubs` como objeto, e não como array;
  - um nome de jogador gerado pelo roteiro que ficava com uma palavra só;
  - a busca por `LUA`, que ignorava os outros jogadores chamados "Meia Lua", criados nas etapas anteriores.
- Apliquei estes achados das revisões:
  - removi código sem uso;
  - refiz o formulário de escalação a cada escalação nova devolvida pela API;
  - passei a mostrar o carregamento quando uma lista recarrega;
  - impedi fechar um diálogo com pedido em andamento;
  - limitei as novas tentativas de consulta às falhas de rede;
  - passei a responder 409 a um clube repetido em cadastros simultâneos;
  - passei a ignorar o corpo nos pedidos sem corpo.
- Apliquei dois achados da revisão do Codex CLI, sobre pedidos simultâneos:
  - a escalação podia gravar um titular que acabou de ficar `DOENTE`;
  - duas edições ao mesmo tempo podiam diminuir a idade do jogador.
- Corrigi os dois travando as linhas dos jogadores antes de validar. Ao corrigir, apliquei a mesma trava na mudança de condição e na exclusão, e passei a ler os dados da partida num só instante do banco. Conferi a correção disparando pedidos simultâneos contra o PostgreSQL. A seção "Decisões e premissas" descreve as travas.
- Descartei o terceiro achado do Codex CLI, que pedia para neutralizar fórmulas de planilha nos nomes do CSV, porque a RN18 pede o nome sem alteração. A seção "Decisões e premissas" registra essa escolha.
- Descartei o oxlint que vem no template do Vite e usei o ESLint com o typescript-eslint e as regras de hooks do React.
- Alterei o tipo do commit do Dockerfile do backend de `build` para `chore`.
- Coloquei o banco na porta 5433 do host porque a 5432 já estava ocupada por um PostgreSQL instalado na minha máquina.

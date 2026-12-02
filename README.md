# DevQuest

**GitHub open source intelligence platform.** A primeira peça é o **Achievement Tracker**: mostra as conquistas de qualquer perfil do GitHub, o nível de cada uma e quanto falta para o próximo, separando o que o GitHub documenta do que a comunidade observou.

[![CI](https://github.com/Felpsqzzw/github-achievement-hunter/actions/workflows/ci.yml/badge.svg)](https://github.com/Felpsqzzw/github-achievement-hunter/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

## O que já funciona

- Consulta de conquistas de qualquer login público, em `/u/<login>`.
- Nível atual e progresso para o próximo:
  - **Pull Shark:** PRs mesclados, pela API de busca do GitHub.
  - **Starstruck:** estrelas do repositório mais popular.
  - As outras mostram **"Verificação manual necessária"**, porque o GitHub não expõe um número confiável para elas.
- Aviso quando a contagem já atingiu um nível que o GitHub ainda não mostrou no perfil, que costuma atualizar com atraso.
- Catálogo com 11 conquistas: 7 disponíveis, 2 históricas e 2 indisponíveis, com critério oficial e critério da comunidade.
- API JSON em `GET /api/achievements/<login>`, com validação do login, cache de 10 minutos e respostas 400, 404, 429 e 502 sem vazar detalhes internos.

> O GitHub **não tem API de conquistas**. Elas são lidas da página pública do perfil (`?tab=achievements`). Se o GitHub mudar o HTML, o parser devolve menos itens em vez de quebrar, e a página mostra o aviso.

## Rodando localmente

Requisitos: Node 20.18 ou mais novo.

```bash
npm install
cp .env.example .env   # opcional: GITHUB_TOKEN aumenta o limite da API
npm run dev            # http://localhost:3000
```

| Comando | O que faz |
| --- | --- |
| `npm run lint` | ESLint com regras strict do typescript-eslint |
| `npm run typecheck` | TypeScript strict em todos os pacotes |
| `npm test` | Vitest |
| `npm run test:coverage` | Vitest com cobertura mínima de 80% |
| `npm run build` | Build de produção do Next.js |

## Arquitetura

```
apps/web                 Next.js 16 (App Router): páginas e rotas de API
packages/shared          Catálogo de conquistas, níveis e schemas Zod
packages/github-client   Cliente REST do GitHub: retry, rate limit, paginação, parser de conquistas
```

Detalhes e decisões em [docs/architecture/overview.md](docs/architecture/overview.md).

## Roadmap

O plano completo está em [docs/PROGRESS.md](docs/PROGRESS.md). Próximos passos:

1. Histórico de conquistas em PostgreSQL com Prisma, para mostrar a evolução no tempo.
2. Cache compartilhado em Redis, quando houver mais de uma instância.
3. Login com GitHub (OAuth) e dashboard de PRs.
4. Open Source Discovery: issues `good first issue` filtradas por linguagem.
5. Testes E2E com Playwright e deploy público.

## Contribuindo

Contribuições são bem-vindas. Leia o [CONTRIBUTING.md](CONTRIBUTING.md). Issues marcadas com `good first issue` são um bom começo.

## Licença

[MIT](LICENSE)

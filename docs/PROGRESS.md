# Progresso

Relatório vivo da Operação Achievement Hunter. Cada sessão de trabalho acrescenta uma entrada no topo.

## 2026-12-02 · Fundação e Achievement Tracker

**Entregue**

- Monorepo npm workspaces: `apps/web` (Next.js 16), `packages/shared`, `packages/github-client`.
- Catálogo de 11 conquistas com status (disponível, histórica, indisponível), critério oficial e critério da comunidade.
- Cliente do GitHub com retry, espera por rate limit (`Retry-After` e `x-ratelimit-reset`), paginação e erros tipados.
- Parser das conquistas da página pública do perfil.
- Página `/u/<login>` e API `GET /api/achievements/<login>` com cache de 10 minutos.
- Estado "critério atingido, aguardando o GitHub" quando a contagem passa do nível mostrado no perfil.
- CI no GitHub Actions: lint, typecheck, testes com cobertura de 80% ou mais e build.
- README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, licença MIT, templates de issue e PR, Dependabot.

**Testes:** 62 testes Vitest passando. Cobertura de 94% nas instruções e 89% nos ramos.

**Testado na tela:** a página com o perfil `Felpsqzzw`, com dados reais. Login inválido devolve 400 e usuário inexistente devolve 404.

**Não feito ainda**

- PostgreSQL, Prisma e Redis: entram quando houver histórico para guardar e mais de uma instância.
- OAuth, dashboard de PRs e Open Source Discovery.
- Testes E2E com Playwright e deploy público.
- Docker local: a virtualização está desligada na BIOS da máquina de desenvolvimento. O CI roda em Linux e não depende disso.

**Observações honestas**

- Antes de o projeto adotar a regra de só contribuições reais, um script gerou 6 PRs artificiais no repositório `achievements-lab`. O repositório foi apagado em 2026-12-02, e esses PRs saíram da contagem.

## Situação das conquistas (Felpsqzzw)

| Conquista | Situação | Caminho legítimo |
| --- | --- | --- |
| Quickdraw | ✅ Conquistada | — |
| Pull Shark | ⏳ 5 PRs mesclados no perfil; o GitHub ainda não mostrou o badge | PRs reais neste projeto e em projetos externos |
| YOLO | ❌ | Um PR próprio, validado pelo CI, mesclado sem review, documentado |
| Pair Extraordinaire | ❌ | Desenvolvimento conjunto com colaboradores humanos |
| Galaxy Brain | ❌ | Respostas técnicas em Discussions |
| Starstruck | ❌ (0/16) | Projeto útil e divulgação orgânica |
| Public Sponsor | ❌ | Só por decisão financeira do proprietário |

## Pontuação do projeto

| Área | Pontos | Hoje |
| --- | --- | --- |
| Arquitetura | 10 | 6 |
| Backend | 15 | 5 |
| Frontend | 10 | 5 |
| Integração GitHub | 15 | 7 |
| Testes e segurança | 15 | 9 |
| Documentação | 10 | 7 |
| Colaboração externa | 15 | 0 |
| Divulgação | 10 | 0 |
| **Total** | **100** | **39** |

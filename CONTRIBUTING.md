# Contribuindo com o DevQuest

Obrigado pelo interesse! Este guia explica como propor mudanças.

## Antes de começar

- Procure uma issue existente ou abra uma nova descrevendo o problema ou a ideia.
- Para mudanças grandes, combine a abordagem na issue antes de escrever código.
- Issues com `good first issue` são pensadas para quem está chegando.

## Ambiente

```bash
npm install
npm run dev
```

## Fluxo

1. Faça um fork e crie um branch a partir de `main`: `feature/…`, `fix/…`, `docs/…`, `test/…` ou `refactor/…`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `perf:`, `security:`.
3. Antes de abrir o PR, rode:

   ```bash
   npm run lint && npm run typecheck && npm test
   ```

4. Abra o PR seguindo o template e ligue a issue (`Closes #123`).
5. O CI precisa passar. Um mantenedor revisa e, se estiver tudo certo, faz o merge.

## Padrões de código

- TypeScript strict. Nada de `any` ou `!` sem justificativa.
- Validar toda entrada externa com Zod.
- Toda regra nova vem com teste. A cobertura mínima é 80%, mas o objetivo é testar comportamento, não bater número.
- Não exponha corpo de resposta do GitHub nem detalhes internos em mensagens para o usuário.

## Coautoria

Use `Co-authored-by:` **somente** para pessoas que participaram de fato da mudança e concordaram em aparecer. Commits ou PRs feitos só para inflar contagens ou conquistas não são aceitos.

## Conduta

Este projeto segue o [Código de Conduta](CODE_OF_CONDUCT.md).

# Arquitetura

## Visão geral

```
Navegador ──► apps/web (Next.js 16)
                ├── /u/[login]                 página renderizada no servidor
                ├── /api/achievements/[login]  JSON
                └── lib/
                     ├── report.ts   cliente único + cache de 10 min
                     ├── tracker.ts  junta catálogo, conquistas e contagens
                     ├── cache.ts    cache TTL em memória, com deduplicação
                     └── errors.ts   erro interno ► resposta segura

packages/github-client ──► api.github.com (REST: usuário, repositórios, busca)
                       └─► github.com/<login>?tab=achievements (HTML público)
packages/shared        ──► catálogo, níveis e schemas Zod
```

## Decisões

### Rotas de API dentro do Next, sem `apps/api` separado

Hoje a API tem uma rota e reaproveita o mesmo código das páginas. Um serviço separado traria deploy, CORS e autenticação entre serviços sem ganho nenhum. Ele passa a fazer sentido quando houver trabalho em segundo plano, como coleta periódica e filas.

### Conquistas lidas do HTML público

O GitHub não tem API de conquistas. O parser:

- procura só os atributos estáveis (`data-achievement-slug`, a imagem e o rótulo de nível);
- devolve lista vazia em vez de lançar erro quando o HTML muda;
- é coberto por testes com um trecho do HTML real.

### Nível ganho e nível medido são coisas diferentes

O perfil mostra o que o GitHub concedeu. A contagem pela API mostra o que já foi feito. Os dois são exibidos separados, porque o GitHub atualiza os níveis com atraso e a contagem pública pode não incluir atividade privada.

### Cache em memória antes de Redis

Com uma instância, um `Map` com expiração resolve e não depende de infraestrutura. Quando houver mais de uma instância, o `TtlCache` dá lugar a um cache Redis com a mesma interface `getOrLoad`.

### Rate limit

O `HttpClient` respeita `Retry-After` e `x-ratelimit-reset`, tenta de novo no máximo 3 vezes e nunca espera mais de 60 segundos numa chamada. Quando desiste, lança `GitHubRateLimitError`, que vira HTTP 429 com `Retry-After` para o cliente.

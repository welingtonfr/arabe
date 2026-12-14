# Regras do projeto

- Não escrever comentários no código (ts, js, mjs, cjs). Expressar intenção com nomes, tipos e funções pequenas. A regra é imposta por `pnpm lint` (`local/no-comments`); só são aceitos pragmas de ferramenta (`eslint-disable`, `@ts-expect-error`, etc.).
- Regra de negócio fica em `src/modules/*/domain` (TypeScript puro). `discord.js` só em `src/adapters/discord` (imposto por `pnpm arch`).
- Moeda no banco/código é `coin_amount`/`coinAmount`; "Floquinho" e o emoji são só apresentação (`src/config/game-config.ts`).
- `src/composition-root.ts` é o único arquivo fora de `src/adapters/discord` autorizado a importar `discord.js` (apenas para ligar tudo).
- Montagem de repositórios de vários módulos fica em `src/infra/db/contexts.ts`; módulos não importam a infra uns dos outros.

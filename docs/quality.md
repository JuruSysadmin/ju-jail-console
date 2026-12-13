# Política de qualidade (anti-slop)

Gates obrigatórios, locais e no CI: `npm run quality` (lint + typecheck +
deadcode) e `npm run build`. O `make deploy` roda `make quality` antes de
build/sync/restart. Warnings de lint falham o gate (`--max-warnings=0`).

## Ferramentas

- ESLint 9 (flat config, `eslint.config.mjs`) com typed linting
  (`typescript-eslint` strictTypeChecked, `projectService`).
- Plugins: react (recommended + jsx-runtime), react-hooks (recommended-latest,
  com regras do React Compiler), jsx-a11y (recommended), sonarjs (recommended),
  import-x (typescript + recommended), unicorn (recommended).
- Knip (código, exports e dependências não utilizados).
- `tsc` com `strict` + `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noImplicitReturns`,
  `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`,
  `useUnknownInCatchVariables`, `noImplicitOverride`.

Versões fixadas pela linha ESLint 9: `eslint-plugin-react` 7.37 e
`jsx-a11y` 6.10 declaram peer `eslint <=9`; `eslint-plugin-unicorn` 65 é a
última linha que aceita ESLint 9.38+ (a 81 exige ESLint >=10.4).

## Limites (todos como erro)

- Complexidade ciclomática 10 (core `complexity`), cognitiva 15
  (`sonarjs/cognitive-complexity`), profundidade 3, parâmetros 4,
  80 linhas/função, 400 linhas/arquivo (descontando comentários e brancos).
- Sem `any` explícito/implícito nas superfícies tipadas (unsafe-* do
  typescript-eslint), sem assertions (`consistent-type-assertions: never`),
  sem non-null assertion, sem `@ts-ignore`/`@ts-nocheck`
  (`ts-expect-error` só com descrição), sem TODO/FIXME/XXX, sem `console.log`.
- Dados externos entram como `unknown` e são validados (zod) nas fronteiras:
  respostas HTTP, banco SQLite local e resposta da API D1.

## Fronteiras Next.js

- Módulos server-only importam `server-only` (erro de build se entrarem no
  bundle do cliente): `shared/ju-jail/server.ts`, `shared/d1/client.ts`,
  `features/auth/credentials-path.ts`.
- `no-restricted-imports` impede que componentes de UI (shell, home,
  formulários, lista) importem esses módulos diretamente.
- Limitação conhecida: a restrição por imports é por caminho de arquivo, não
  por detecção de `"use client"`; a garantia no bundle vem do pacote
  `server-only` + build do Next.

## Exceções justificadas

- `unicorn/no-null`: desligado. `null` faz parte dos contratos externos
  consumidos (payloads zod anuláveis, linhas D1, tipos Fluent); banir a
  palavra forçaria conversões com perda em todas as fronteiras.
- `unicorn/filename-case`: aceita kebab-case (módulos) e PascalCase
  (componentes), convenção React do projeto.
- `unicorn/catch-error-name`: o projeto nomeia o parâmetro de catch como
  `cause` (o valor é inspecionado e relançado/encadeado).
- Knip `ignoreDependencies: fluentui-next-appdir-directive` — usado como
  string de plugin SWC no `next.config.mjs`, invisível à análise estática.
- Knip `ignoreFiles: **/*.d.mts` — declaration do módulo JS
  `access-identity.mjs`, referenciada só pelo TypeScript.
- Knip `ignoreExportsUsedInFile` para tipos: tipos usados dentro do próprio
  arquivo (inclusive via inferência) não são <i>dead code</i>.

## O que depende de revisão humana

Estas regras não são automatizáveis por completo e exigem julgamento na
revisão: `useEffect` como orquestração genérica (além dos casos que
`react-hooks/set-state-in-effect` pega), responsabilidade excessiva de
componente, estado duplicado/derivado, abstrações prematuras, decisão de
extrair ou não uma função para satisfazer métricas, adequação da estratégia
de erro (recuperar/traduzir/propagar) e valores mágicos de domínio.

## Resultado da adoção inicial

Configurado e verde em `lint`, `typecheck`, `knip` e `build`. Correções
reais feitas na adoção incluíram: tipagem do módulo JS de identidade
(declaration `.d.mts`) em vez de `any` propagado, validação zod das linhas
do SQLite e da resposta D1 no lugar de casts, remoção de código morto
(funções sem chamadores e re-exports de barrel não utilizados), extração de
subcomponentes/helpers nos componentes grandes e remoção das branches
mortas apontadas por `no-unnecessary-condition`.

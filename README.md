# Ju-Jail Console

Aplicação Next.js (App Router) autenticada pelo Cloudflare Access. O servidor
HTTPS valida o JWT, consulta a associação no D1 e carrega a credencial do
principal no cofre do serviço para chamar `@ju-jail2/sdk`.

## Stack

- Next.js 16 + React 19 + Fluent UI
- `@ju-jail2/sdk` 0.4.1 (somente servidor)
- Cloudflare Access (login humano) + D1 (diretório) + Service Token (API Ju-Jail)
- Inventário de sandboxes em SQLite local (`CONSOLE_STATE_DIR`)

## Operação

Configure o ambiente conforme [docs/d1.md](docs/d1.md) e [.env.example](.env.example).

```bash
npm install
npm run typecheck
npm run build
npm start
```

## Deploy

```bash
make deploy
```

Sync + build no diretório apontado por `~/.local/share/ju-jail/playground-candidate`
e restart do unit systemd do host. O processo escuta `127.0.0.1:3000` com TLS.

## Mapa

```
src/
  features/auth/     JWT Access, D1, cofre de credenciais
  features/home/     Tela inicial (sessão / vínculo)
  features/shell/    Layout com sidebar
  features/sandboxes Lista/create/open + workbench (exec/files/transfer/stop)
  shared/ju-jail/    Helpers do SDK e respostas de erro
  shared/http/       parseJsonBody
  app/api/auth/status
  app/api/sandboxes                 GET list / POST create
  app/api/sandboxes/[id]            GET inspect / DELETE stop
  app/api/sandboxes/[id]/exec      POST runCommand
  app/api/sandboxes/[id]/files     GET read / PUT write
  app/api/sandboxes/[id]/upload    POST binary → R2 transfer
  app/api/sandboxes/[id]/download  GET binary ← R2 transfer
server.mjs           HTTPS + gate Access antes do Next
```


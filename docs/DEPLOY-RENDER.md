# Deploy no Render.com (SwiftSale / Vite + React)

Este app é um **site estático** (build do Vite → pasta `dist`). Dados ficam no **localStorage** do navegador; não é necessário servidor Node em produção.

## Opção A — Blueprint (`render.yaml`)

1. Faça commit do arquivo `render.yaml` na raiz do repositório.
2. No [Render Dashboard](https://dashboard.render.com), clique em **New +** → **Blueprint**.
3. Conecte o repositório Git (GitHub/GitLab/Bitbucket).
4. O Render detecta o `render.yaml` e cria o **Static Site** com build e rewrite para SPA.

## Opção B — Static Site manual (sem YAML)

1. **New +** → **Static Site**.
2. Conecte o mesmo repositório.
3. Configure:
   - **Build Command:** `corepack enable && pnpm install --frozen-lockfile && pnpm run build`  
     (ou `npm ci && npm run build` se usar só `package-lock.json`)
   - **Publish directory:** `dist`
4. Em **Redirects/Rewrites** (ou **Routes**), adicione:
   - **Source:** `/*`
   - **Destination:** `/index.html`
   - **Action:** **Rewrite** (não redirect 301)

Sem esse rewrite, rotas como `/login` ou `/relatorios` dão 404 ao abrir direto ou ao atualizar a página.

## Requisitos

- **Node.js:** 18+ (o Render costuma usar uma versão recente; se precisar fixar, use `engines` no `package.json` ou um arquivo `.node-version` na raiz).
- **Branch:** normalmente `main` ou `master` (ajuste no painel se for outra).

## Domínio e HTTPS

- O Render fornece URL `https://<nome>.onrender.com`.
- Domínio próprio: **Settings** → **Custom Domains**.

## Limitações (importante)

- **Dados no navegador:** cada dispositivo tem seu próprio `localStorage`; não há sincronização entre usuários ou backup no servidor.
- **Plano gratuito:** o site pode “hibernar” em serviços dinâmicos; **Static Sites** no Render costumam ser servidos via CDN sem esse comportamento, mas confira o plano atual na documentação do Render.

## Build local (teste antes do deploy)

```bash
npm ci
npm run build
npx vite preview
```

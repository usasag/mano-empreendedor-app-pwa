# Plano: Correções, Rebranding "Rede Pró-Família", Domínio e Migração Cloudflare

## Contexto

O app (Next.js 16 + React 19 + Chakra v3 PWA, projeto Firebase `mercado-profamilia-app`) apresenta:
- Bugs visíveis de renderização (Tickets em branco, header de Mentorias invisível).
- Necessidade de renomear "Mercado Pró-Família" → **"Rede Pró-Família"** em todo o produto.
- Apontar para o domínio já adquirido **redeprofamilia.com.br**.
- Direção estratégica de arquitetura: **mais escalável e de menor custo, tendendo a "full Cloudflare"**.

A investigação (3 agentes de exploração + pesquisa atual) revelou que os dois bugs relatados são **sintomas de uma causa-raiz sistêmica** que afeta ~35 arquivos, e que o app está numa migração **meio-caminho** (split-brain: parte em MongoDB, parte em Firestore; Auth 100% Firebase; storage já em R2). A migração "full Cloudflare" é um re-plataformamento grande e de alto risco que **não deve ser acoplado** às correções e ao rebranding urgentes.

**Resultado pretendido:** app visível e funcional, rebrandizado, no domínio novo — e um caminho de migração Cloudflare faseado, com portões de decisão explícitos, executado separadamente.

---

## Frente 1 — Correção dos bugs de renderização (SHIP-BLOCKER, prioridade máxima)

### Causa-raiz (hipótese forte, a confirmar em runtime)
`babel-plugin-react-compiler` 1.0.0 (`next.config.ts:17`, `reactCompiler: true`, sem opt-out) memoiza os componentes `motion.create(Box)`; a transição `animate` não dispara e o elemento fica preso em `initial: { opacity: 0 }` — presente no DOM (texto copiável) mas invisível.

**Blast radius (do audit):** o padrão está em ~35 arquivos. Páginas que ficam **totalmente/majoritariamente em branco**: `tickets`, `login`, `register`, `complete-profile`, `recovery`, `faq`, `privacidade`, `termos`, `cart`, `events`, `resources`, home logado (`app/page.tsx`) e a **landing pública** (`components/LandingPage.tsx`). Páginas **parcialmente** afetadas (só header/seções): `mentorship`, `desapega` e várias outras. O guard `useReducedMotion()` existente **não resolve** (retorna `false` no primeiro paint).

### Abordagem
1. **Confirmar a causa** localmente antes do fix amplo: reproduzir `/tickets` em branco e testar o efeito de desligar o React Compiler (ou aplicar opt-out em uma página) para provar que é o compiler.
2. **Fix root-cause recomendado:** tornar a visibilidade do conteúdo **independente da animação** — as animações aqui são apenas fade-in decorativo de montagem; conteúdo nunca deveria depender de a animação completar. Concretamente, uma das duas rotas (decidir na confirmação):
   - (a) **Opt-out do compiler** nos arquivos que usam `motion` (diretiva por-arquivo), mantendo o React Compiler no resto; ou
   - (b) **Remover o `initial: opacity/y: 0`** (ou trocar por fade via CSS) para que o conteúdo já nasça visível, com a animação como enhancement.
   - Preferência: (b) por ser robusta contra compiler *e* hidratação; centralizar o padrão de animação num wrapper compartilhado reduz a superfície de 35 arquivos.
3. **Guardrail:** adicionar `eslint-plugin-react-compiler` para sinalizar componentes incompatíveis no futuro (hoje não há sinal de lint).

### Arquivos-chave
`next.config.ts` (config do compiler), `src/hooks/useReducedMotion.ts`, e os ~35 arquivos com `motion.create` (route pages em `src/app/**/page.tsx` + `src/components/LandingPage.tsx`, `BottomNav.tsx`, cards de marketplace, etc.). Detalhe da nota especial: `register` usa `animate` de **largura** numa barra de progresso (`app/register/page.tsx`) — tratar para não colapsar a 0.

### Validação
Rodar `npm run dev` e verificar visualmente que `/tickets`, `/login`, `/register`, `/mentorship`, landing e home renderizam por completo; `npm run typecheck` + `npm run lint`.

---

## Frente 2 — "Tickets" → "Suporte" + demais correções do audit

### Renomear Tickets → Suporte
- Alterar o **rótulo** de navegação e o título da página (chaves em `src/lib/i18n/messages/navigation.ts` e `tickets.ts`, pt-BR e en-US) de "Tickets" para "Suporte".
- Manter a **rota** `/tickets` para não quebrar links (só muda o texto exibido). Opcional: adicionar redirect `/suporte` → `/tickets`.

### Correções adicionais identificadas (priorizadas)
| Sev. | Item | Local |
|---|---|---|
| Alta | Fluxo de recuperação de senha 100% hardcoded (sem i18n) | `src/app/recovery/page.tsx` |
| Alta | Todo o `admin/**` e `features/metrics/**` sem i18n | `src/app/admin/**`, `src/features/metrics/**` |
| Alta | `getMessage` devolve a chave crua silenciosamente em chave faltante | `src/lib/i18n/messages/index.ts` — adicionar warning em dev + diff de chaves |
| Média | Stores engolem erro de fetch → estado vazio indistinguível de falha | `features/{mentorship,marketplace,tickets,events,purchases}/store.ts` — adicionar flag de erro |
| Média | Normalização Date/Timestamp inconsistente → "Invalid Date" | `desapega/item/[id]/page.tsx`, `desapega/chat/[id]/page.tsx` — usar o guard `.toDate()` já usado em tickets/mentorship |
| Baixa | `Math.random()`+`substr` para IDs → usar `crypto.randomUUID()` | `my-courses/[courseId]/page.tsx` |
| Baixa | SW referencia ícones inexistentes (`icon-192x192`, `icon-72x72`) | `public/firebase-messaging-sw.js` |
| Baixa | Tab de chat em grupo desabilitada/comentada em produção | `src/app/desapega/page.tsx` |
| Baixa | `next.config.ts images.remotePatterns` só permite Firebase Storage (não o domínio R2) | `next.config.ts` |

### Validação
`npm test -- --run` nos módulos tocados; `typecheck` + `lint`; verificação visual do fluxo de recovery e do menu (Suporte).

---

## Frente 3 — Rebranding "Mercado Pró-Família" → "Rede Pró-Família"

### Escopo (do mapa de footprint)
- **Fonte única de verdade:** `src/lib/i18n/messages/common.ts` (`appName`). Além dela, ~30 pontos com o nome literal: componentes de layout (`TopBar`, `MobileMenu`), `LandingPage`, `InstallPrompt`, onboarding, `my-store`, `PurchasePrompt/History`, `cart/utils.ts` (+ teste), conteúdo legal (`src/content/legal/*`), e chaves i18n (`legal-pages`, `product`, `home`, `marketplace`, `profile-page`, `cart`, `landing`).
- **Metadata/PWA:** `src/app/layout.tsx` (title, appleWebApp, openGraph siteName), `public/manifest.json` (name/short_name).
- **Backend:** `functions/src/helpers/email.ts` (FROM_EMAIL display + `<h1>` + footer), `public/firebase-messaging-sw.js` (título default de push), `firebase.json:96` (`oAuthBrandDisplayName`).
- **Docs:** `README.md`, `CLAUDE.md`.
- **Padronizar acento:** o código mistura "Pró-Família", "Pró-Familia" e "Pro-Familia" → padronizar em **"Rede Pró-Família"**.

### NÃO renomear (distinções importantes)
- Item de navegação "Mercado" = seção marketplace (não é a marca) — manter.
- "Mercado Livre"/"Mercado Pago" (specs) = terceiros — não tocar.
- Logos: arquivos já se chamam `pro-familia-logo-*.png` (não "mercado"); só trocar a **arte** se o logo for redesenhado — verificar visualmente antes.

### Identificadores de infra (FLAG — não são rename trivial)
Firebase project id `mercado-profamilia-app` (imutável no GCP; define `.web.app`), função SSR `ssrmercadoprofamiliaapp`, storage bucket, service account. **Decisão necessária:** manter o project id atual (transparente ao usuário, pois o domínio será redeprofamilia.com.br) **ou** criar projeto novo `rede-profamilia` e migrar (mais limpo, mais trabalho). Recomendação: **manter o project id** — o usuário final só vê o domínio novo. (MongoDB já é `rede-profamilia` e R2 já é `profamilia-assets`.)

### Validação
Busca global garantindo zero ocorrências de "Mercado Pró-Fam…" (fora das exceções); PWA instalando com nome novo; email de teste (`npm run test:mail`) com marca nova.

---

## Frente 4 — Domínio redeprofamilia.com.br (eu preparo config + passo a passo)

### Recomendação de arquitetura do domínio
Como a direção é Cloudflare e o último commit já mira "rotas via Cloudflare", **colocar o Cloudflare na frente** (DNS + proxy/CDN/SSL da Cloudflare apontando para o Firebase Hosting atual). Isso deixa o domínio no ar rápido e **não muda o DNS** quando migrarmos o hosting para Workers depois.

### Mudanças no repositório (código/config)
- `functions/src/helpers/email.ts` e `functions/src/helpers/notifications.ts`: trocar o fallback `APP_URL` de `mercado-profamilia-app.web.app` → `https://redeprofamilia.com.br`.
- `src/app/layout.tsx`: adicionar `metadataBase` + canonical/openGraph.url para o domínio novo (hoje inexistente).
- `next.config.ts`: adicionar o hostname do domínio/R2 público em `images.remotePatterns`.
- `.env`: `APP_URL`, `NEXT_PUBLIC_*` de domínio, `FROM_EMAIL` (sender @redeprofamilia.com.br no Resend, com verificação de domínio).
- Firebase: adicionar `redeprofamilia.com.br` como **authorized domain** do Auth e no consent do Google OAuth; `oAuthBrandDisplayName`.

### Passo a passo (fora do repo — entregarei como checklist)
DNS na Cloudflare (registros A/CNAME + proxy), custom domain no Firebase Hosting **ou** cutover para Cloudflare, verificação de domínio no Resend (SPF/DKIM), atualização dos authorized domains do Firebase Auth. **Requer seu acesso** ao registrador/Cloudflare e ao console Firebase.

---

## Frente 5 — Migração "full Cloudflare" (faseada, com PORTÃO DE DECISÃO)

### Estado atual (mapa de acoplamento)
- **Storage:** já em Cloudflare R2 (rotas edge). ✅ Pronto.
- **Hosting/SSR:** Firebase Hosting → função GCF `ssrmercadoprofamiliaapp` (us-central1).
- **DB split-brain:** MongoDB Atlas (users, marketplace, desapega) + Firestore (learn, events, mentorship, tickets, reviews, purchases, resources, tutorials, platforms, metrics, notifications).
- **Auth:** Firebase Auth (client) + roles via custom claims → regras do Firestore.
- **Functions:** GCF v2 triggers do Firestore → `dispatchNotification()` (grava no Firestore + FCM + Resend). Vários triggers já "mortos" (stores/products/users foram pro Mongo).

### Achados atuais que moldam a decisão (pesquisa julho/2026)
- Next 16 roda em **Cloudflare Workers via `@opennextjs/cloudflare`** (runtime Node com `nodejs_compat`) — viável.
- **MongoDB em Workers é problemático**: driver depende de `net/tls` sockets; **Atlas Data API foi deprecada**. Manter Mongo + hospedar em Workers exige proxy HTTP ou é frágil.
- **Cloudflare D1** (SQLite): mais barato e escalável para leitura, scale-to-zero, mas **limite de 10 GB/DB**, single-thread por DB, e exige **modelo relacional** (reescrever o acesso a dados documental).
- **Firebase Auth pode PERMANECER**: dá para verificar o ID token no edge (jose / lib zero-dep). Isso **elimina o item de maior risco** (reconstruir auth).

### Recomendação e faseamento
1. **Fase A — Hosting → Cloudflare Workers (OpenNext)**, mantendo Firebase Auth e os bancos atuais. Adicionar `@opennextjs/cloudflare` + `wrangler`. Ponto de atenção: leituras Mongo no SSR sob Workers (validar `nodejs_compat` ou expor via rota Node/edge dedicada).
2. **Fase B — Consolidar o banco (PORTÃO DE DECISÃO).** O split-brain Mongo+Firestore já é um passivo. Opções:
   - **D1 (SQLite)** — "full Cloudflare", menor custo/escala p/ leitura, maior esforço de reescrita (relacional) + migração de dados (Firestore *e* Mongo).
   - **Consolidar em MongoDB Atlas** — menos reescrita, mas não é "full Cloudflare" e tem atrito em Workers.
   - **Híbrido** (D1 p/ relacional + Durable Objects/KV p/ casos específicos).
   - *Esta decisão precisa de um plano de design próprio antes de executar.*
3. **Fase C — Eventing/notificações fora do Firestore triggers.** Reescrever `dispatchNotification()` para ser chamado do write-path (server actions) ou via triggers do Atlas/Change Streams; **FCM → Web Push (VAPID)** num Worker (re-subscription dos clientes); Resend é portável.
4. **Fase D — Auth (opcional/último):** só reconstruir se houver motivo; caso contrário manter Firebase Auth verificado no edge.

### Validação
Cada fase com deploy de preview no Workers, testes de smoke das rotas, e verificação de custo real vs. Firebase antes de cutover.

---

## ⚠️ Call-out de segurança (independente das frentes)
O `.env.local` está versionado/legível e contém **segredos vivos**: API key Firebase, chave privada da service account, Resend API key, chaves R2, e URI Mongo com senha. **Recomendo rotacionar todos os segredos** e garantir `.gitignore`, independentemente do rebranding/migração.

---

## Sequenciamento recomendado
1. **Frente 1** (bugs de render) — desbloqueia o app.
2. **Frente 2** (Suporte + correções do audit).
3. **Frente 3** (rebranding) — pode ir junto/depois da 2.
4. **Frente 4** (domínio) — depende do rebranding (URLs/metadata).
5. **Frente 5** (Cloudflare) — separada, com seus próprios portões de decisão; começar por Fase A depois que 1–4 estabilizarem.
- **Segurança:** rotação de segredos assim que possível.

## Decisões em aberto (preciso confirmar antes de executar as frentes correspondentes)
1. **Fix do bug (Frente 1):** rota (a) opt-out do compiler vs (b) remover `opacity:0` inicial — confirmo após reproduzir.
2. **Project id Firebase (Frente 3):** manter `mercado-profamilia-app` (recomendado) vs criar `rede-profamilia`.
3. **Banco na migração (Frente 5, Fase B):** D1 vs manter Mongo vs híbrido.

## Não-objetivos (por ora)
- Reconstruir o sistema de Auth (manter Firebase Auth).
- Redesign visual do logo (só trocar arte se você fornecer).
- Migração de dados em massa antes de a decisão de banco (Fase B) estar fechada.

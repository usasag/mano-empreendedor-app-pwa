# Frente 5 — Decisão de arquitetura (custo × escala)

## Contexto
Objetivo declarado: arquitetura **mais escalável com o menor custo possível**. Decisões já tomadas pelo usuário:
- **MongoDB Atlas fica** (não migrar para Cloudflare D1).
- **Domínio `redeprofamilia.com.br` já conectado ao Firebase Hosting** (verificado).
- Firebase Auth mantido; storage já em Cloudflare R2.

Este documento compara os caminhos e recomenda um, **sem executar** — é para você decidir.

## Estado atual (recap)
- **Hosting/SSR:** Firebase Hosting → Cloud Function `ssrmercadoprofamiliaapp` (us-central1).
- **Banco (split-brain):** MongoDB Atlas para `users`, `marketplace`, `desapega`; **Firestore** para `learn, events, mentorship, tickets, reviews, purchases, resources, tutorials, platforms, metrics, notifications`.
- **Auth:** Firebase Auth (client) + role em custom claim → regras do Firestore autorizam por `request.auth.token.role`.
- **Functions:** GCF v2, triggers do Firestore → `dispatchNotification()` (grava in-app no Firestore + FCM push + e-mail Resend).
- **Storage:** Cloudflare R2 (pronto).

**Observação-chave:** o maior passivo de custo/complexidade **não é o hosting — é o split-brain de banco**. Manter Firebase (Firestore + regras + Auth claims + triggers) *e* MongoDB ao mesmo tempo dobra a superfície operacional e mantém você pagando/dependendo de dois bancos.

---

## Caminho A — Ficar no Firebase Hosting + Mongo + R2, e otimizar
Não re-plataformar. Tratar a Frente 5 como **otimização** do stack atual.

- **O que envolve:** revisar índices do MongoDB Atlas; caching (Next `revalidate`/headers, o `next-pwa` já cacheia navegação); revisar as Cloud Functions (há triggers "mortos" de stores/products/users que foram pro Mongo — remover); revisar `maxPoolSize:1` do Mongo (`src/lib/mongodb.ts`) que pode serializar/segurar conexões sob concorrência; conferir runtimes edge vs node das rotas.
- **Custo:** Firebase Hosting SSR roda em Cloud Functions (plano Blaze: por invocação + GB-s + egress). Para o volume de um app comunitário, tende a ficar em faixa baixa/gratuita; fica caro só em tráfego alto sustentado.
- **Esforço:** baixo. Dias, não semanas. Zero risco de re-plataforma. Aproveita o setup de domínio recém-feito.
- **Risco:** baixo.

## Caminho B — Migrar hosting para Cloudflare Workers (mantendo Mongo)
Mover o Next para Cloudflare Workers via **`@opennextjs/cloudflare`** (OpenNext), mantendo MongoDB.

- **O que envolve:**
  1. Adicionar OpenNext + `wrangler`, configurar `nodejs_compat`.
  2. **Acesso ao Mongo em Workers** — ponto crítico: o driver do MongoDB historicamente não conecta bem em Workers (usa sockets `net/tls`); a Cloudflare vem melhorando o Node-compat, mas é **incerto**. Plano B: expor o Mongo via um proxy HTTP (a Atlas Data API foi **descontinuada**, então seria um proxy próprio/serviço).
  3. **Auth:** manter Firebase Auth verificando o ID token no edge (lib `jose`/zero-dep) — viável.
  4. **Functions/eventing:** os triggers do Firestore não existem no Cloudflare; a parte de notificações que ainda depende do Firestore precisaria ser re-arquitetada (emitir do write-path, ou Atlas Triggers/Change Streams); FCM → Web Push (VAPID) num Worker; Resend é portável.
  5. **Domínio:** re-apontar `redeprofamilia.com.br` do Firebase Hosting para o Cloudflare (descarta parte do setup atual).
- **Custo:** Workers é barato em escala (plano ~US$5/mês, 10M req inclusas, CPU barato) — normalmente mais barato que GCF SSR em tráfego alto.
- **Esforço:** alto (semanas), com um risco técnico real e não resolvido (Mongo em Workers).
- **Risco:** alto — o item Mongo-em-Workers pode exigir o proxy HTTP; eventing/notificações é re-arquitetura.

---

## Workstream ortogonal (independe de A/B) — Consolidar o banco em MongoDB
Como o MongoDB fica, o movimento de **maior ROI para custo/escala/manutenção** é **terminar de tirar as coleções do Firestore** e ir 100% Mongo:
- Migrar `learn, events, mentorship, tickets, reviews, purchases, resources, tutorials, platforms, metrics, notifications` (dados + reescrever os `services.ts` no padrão `"use server"` + Mongo já usado por users/marketplace/desapega).
- Re-arquitetar a **autorização** que hoje mora nas regras do Firestore (via `token.role`) para **server actions/API com verificação de role** (já que sem Firestore não há regras). Firebase Auth continua como provedor de identidade.
- Reescrever a **pipeline de notificações** para ser chamada do write-path (as functions já leem usuários do Mongo; falta trocar os gatilhos do Firestore).
- **Ganho:** deixa de pagar/depender do Firestore, remove o split-brain e os triggers mortos, simplifica o modelo. **Custo:** é o maior item de engenharia, mas é o que realmente reduz custo recorrente e complexidade.
- **Risco:** médio-alto (migração de dados + reescrita de autorização), mas incremental (coleção por coleção).

---

## Recomendação
1. **Agora:** Caminho **A** (ficar no Firebase Hosting) + as otimizações baratas. Preserva o domínio recém-configurado, zero risco, e o hosting não é o gargalo de custo hoje.
2. **Maior ROI real:** planejar e executar, de forma **incremental**, a **consolidação do banco em MongoDB** (workstream ortogonal). É o que de fato corta custo/complexidade — mais do que trocar o hosting.
3. **Caminho B (Cloudflare Workers):** adiar. Só compensa se o tráfego crescer a ponto do custo do GCF SSR incomodar, e mesmo assim depende de resolver Mongo-em-Workers. Reavaliar depois da consolidação do banco.

## Não-objetivos
- Migrar para Cloudflare D1 (decisão: manter Mongo).
- Re-apontar o domínio para fora do Firebase Hosting neste momento.
- Reconstruir o Firebase Auth (mantido).

## Decisão que preciso de você
- Seguir a recomendação (A + consolidação de banco incremental)? 
- Ou priorizar o Caminho B (Workers) mesmo com o risco Mongo?
- Se for a consolidação de banco: começamos por qual coleção? (sugiro `notifications` + `tickets`, que são as mais acopladas ao eventing, ou as de menor risco primeiro como `events`/`resources`.)

## Como validar (qualquer caminho)
- Deploy de preview + smoke test das rotas críticas (login, marketplace, suporte, admin).
- Medir custo real (Firebase billing / Cloudflare analytics) antes de qualquer cutover.
- Migração de dados sempre com dump/verificação de contagem antes de trocar a leitura.

# Consolidação do banco em MongoDB (Frente 5 — Caminho A + consolidação)

## Contexto
Decisão: manter MongoDB e, incrementalmente, tirar as coleções restantes do Firestore para ir 100% Mongo (menor custo/complexidade; fim do split-brain). Firebase Auth continua como provedor de identidade; R2 continua para arquivos.

Coleções ainda no Firestore: `learn` (courses/enrollments), `events`, `mentorship`, `tickets`, `reviews`, `purchases`, `resources`, `tutorials`, `platforms`, `metrics`/`audit_logs`, `notifications`.

## ⚠️ Descoberta que redefine a prioridade: lacuna de autorização
Os services **já migrados** para Mongo (`marketplace`, `desapega`, `users`) são server actions (`"use server"`) que **não verificam a identidade nem o role de quem chama** — não há `verifyIdToken`, não há checagem de ownership/role. Hoje a proteção é só (a) o gating no cliente e (b) o cookie `__session`, que é apenas um flag de presença (não é identidade).

No Firestore, as **regras** (`request.auth.token.role`, ownership) faziam essa autorização. Ao mover para o Mongo, essa camada foi perdida e **não substituída**. Consequência: um usuário autenticado poderia, em tese, invocar ações de escrita de outro (ex.: atualizar produto de loja alheia) chamando a server action diretamente — o servidor não valida.

**Portanto a consolidação NÃO é só "mover dados + reescrever services". O pré-requisito é criar autorização server-side** — que também fecha a lacuna já existente nas coleções migradas.

## Fase 0 (pré-requisito) — Autorização server-side
Criar um helper (ex.: `src/lib/auth/server.ts`) que, dentro das server actions, obtém e verifica o usuário atual via Firebase Admin (`adminAuth.verifyIdToken`), retornando `{ uid, role }`. As ações passam a exigir isso e a checar role/ownership.

**Decisão necessária (mecanismo de repasse do token):**
- **(rec.) Session cookie do Firebase**: trocar o `__session` (hoje "1") por um *Firebase session cookie* real (criado server-side a partir do ID token no login, via `adminAuth.createSessionCookie`), que as server actions e o middleware verificam. Mais robusto; middleware passa a validar de verdade.
- **Alternativa**: cliente envia o ID token como argumento das server actions; o servidor verifica. Menos invasivo, porém repassar token em toda ação é chato e fácil de esquecer.

Sem essa fase, migrar mais coleções só amplia o buraco.

## Recipe por coleção (padrão já usado em users/marketplace/desapega)
1. **Reescrever `services.ts`** → `"use server"` + `mongoDb.collection(<name>)`. Docs com `_id` + `id` = `crypto.randomUUID()`, timestamps como ISO string; mapear ISO→`Date` ao alimentar UI que formata data.
2. **Uploads**: se a entidade tem imagem/arquivo, o upload é client-side (R2) e a action recebe a URL — nunca `File`.
3. **Autorização**: aplicar o helper da Fase 0 (checar role/ownership) em toda escrita.
4. **Migração de dados**: script `tsx` que lê do Firestore (admin SDK) e grava no Mongo (contagem antes/depois; idempotente). **Rodado por você** (acesso a prod).
5. **Consumidores**: como as actions viram server-side, ajustar chamadas no cliente (padrão: página faz upload → chama action).

## Eventing / notificações (coleções acopladas)
`tickets`, `reviews`, `events`, `mentorship`, `learn`, `notifications` disparam a pipeline via **triggers do Firestore** (`functions/src/triggers/*` → `dispatchNotification`). Ao sair do Firestore, o eventing precisa migrar:
- Emitir a notificação **do write-path** (a própria server action chama `dispatchNotification`), OU usar **MongoDB Atlas Triggers / Change Streams**.
- As functions **já leem usuários do Mongo**; falta trocar o gatilho. Recomendo: chamar a dispatch a partir da server action (mais simples e explícito).
- `notifications` (in-app) passa a ser coleção Mongo lida/escrita por actions.

## Ordem sugerida (incremental, do menor risco ao maior)
1. **Fase 0** — autorização server-side (fundacional).
2. **`platforms`** — CRUD puro, admin-only, sem trigger, sem imagem. **Estabelece o padrão** de migração + autorização. (services em `src/features/platforms/services.ts`.)
3. `tutorials`, `resources` — CRUD admin + leitura pública; `resources` tem download já parcialmente em Mongo (alinhar).
4. `events` — CRUD + trigger simples (onEventCreated).
5. `reviews` — trigger + denormalização de rating (hoje quebrada p/ alvos Mongo — corrigir junto).
6. `learn`, `mentorship`, `tickets` — mais lógica + triggers/eventing.
7. `purchases`, `metrics`/`audit_logs`, `notifications` — fechar; migrar o eventing.
8. **Aposentar o Firestore**: remover regras/índices/triggers e a dependência do client SDK do Firestore só depois que TUDO migrar.

## Custo/benefício
- **Ganho:** fim do split-brain, para de pagar/depender do Firestore, remove triggers mortos, **fecha a lacuna de autorização**, simplifica deploy.
- **Esforço:** grande, mas incremental e verificável coleção a coleção.
- **Risco:** médio — mitigado por migração idempotente com verificação de contagem e por manter leitura dupla durante o corte de cada coleção, se necessário.

## Validação (por coleção)
- Migração: dump + contagem Firestore vs Mongo antes de trocar a leitura.
- `npm run typecheck`/`lint`; testar CRUD no app; para coleções com notificação, disparar um evento de teste e confirmar in-app + push + e-mail.

## Decisões que preciso de você
1. **Mecanismo de autorização (Fase 0):** session cookie do Firebase (recomendado) vs ID token por argumento?
2. Confirmar a **ordem** (começar por Fase 0 + `platforms`)?
3. A migração de dados de cada coleção será **você** rodando o script `tsx` que eu escrever, certo?

# Sprint Plan: Tradução Completa para Inglês (PT-BR -> EN)

## Objetivo
Entregar internacionalização (i18n) do aplicativo completo com suporte a PT-BR e EN, mantendo PT-BR como idioma padrão e habilitando inglês por seleção de usuário.

## Escopo da Sprint
- Internacionalização da UI web (app `src/app` + componentes + stores com labels/toasts).
- Internacionalização de mensagens do lado servidor (Cloud Functions: notificações, e-mails e textos sistêmicos).
- Base de arquitetura i18n com fallback, pluralização e formatação de data/número.
- QA funcional e visual dos fluxos críticos em dois idiomas.

## Fora de escopo (nesta sprint)
- Tradução de conteúdo criado por usuários (descrições de loja/produto/curso etc.).
- Tradução automática com IA em runtime.
- Suporte multilíngue além de PT-BR e EN.

---

## Arquitetura proposta

### Biblioteca
- Usar `next-intl` (recomendado para Next.js App Router).

### Estrutura de arquivos
- `src/i18n/config.ts` (locales suportados e default).
- `src/i18n/request.ts` (resolver locale da requisição).
- `messages/pt-BR.json` e `messages/en.json` (catálogo por namespace).
- `src/lib/i18n/format.ts` (format helpers para datas/valores).

### Persistência de idioma
- Preferência no perfil do usuário (`users.preferredLanguage`).
- Fallback: `pt-BR`.
- Para não autenticado: cookie/localStorage com fallback `pt-BR`.

### Estratégia de migração de textos
- Substituir strings hardcoded por chaves `t("namespace.key")`.
- Padronizar namespaces por domínio:
  - `common`, `auth`, `profile`, `marketplace`, `learn`, `mentorship`, `tickets`, `notifications`, `admin`, `errors`, `toasts`, `emails`.

---

## Backlog da sprint (com estimativa)

Legenda: `SP` (story points)

### EPIC 1 - Fundação i18n (13 SP)

1. **Setup de i18n no App Router** (5 SP)
   - Adicionar `next-intl` e provider global no layout.
   - Criar resolução de locale e fallback.
   - Critério: app renderiza com locale atual sem quebrar rotas.

2. **Catálogo inicial + convenções de chave** (3 SP)
   - Criar `messages/pt-BR.json` e `messages/en.json`.
   - Definir padrão de nomenclatura de chaves.
   - Critério: `common` + `errors` + `toasts` com chaves base disponíveis.

3. **Seletor de idioma + persistência no perfil** (5 SP)
   - Adicionar seletor em Perfil/Configurações.
   - Salvar em `users.preferredLanguage`.
   - Critério: reload mantém idioma escolhido.

### EPIC 2 - Tradução de fluxos de acesso e base (13 SP)

4. **Auth + onboarding + complete-profile + register** (5 SP)
   - Traduzir telas, validações e toasts.
   - Critério: fluxos de login/cadastro completos em EN.

5. **Layout global e navegação** (3 SP)
   - Sidebar, MobileMenu, TopBar, BottomNav, prompts globais.
   - Critério: navegação sem texto hardcoded.

6. **Páginas institucionais e erros** (5 SP)
   - Home pública, FAQ, Termos, Privacidade, ErrorBoundary.
   - Critério: páginas estáticas 100% traduzidas.

### EPIC 3 - Módulos de negócio (21 SP)

7. **Marketplace + My Store + produtos + compra** (8 SP)
   - `src/app/marketplace/**`, `src/app/my-store/**`, componentes marketplace.
   - Critério: criar/editar loja e produto sem strings fixas.

8. **Cursos e aprendizado** (5 SP)
   - `learn`, `my-courses`, módulos/inscrição.
   - Critério: criação/gestão de curso em EN funcional.

9. **Mentoria e tickets** (5 SP)
   - `mentorship`, `tickets`, chat/estados/toasts.
   - Critério: solicitações/status/comunicação traduzidos.

10. **Recursos, eventos, desapega, carrinho** (3 SP)
   - Critério: fluxos principais sem hardcoded.

### EPIC 4 - Admin, notificações e backend textual (13 SP)

11. **Admin completo** (5 SP)
   - Tabs/admin activity labels/status/source já mapeados para PT; adicionar EN.
   - Critério: painel admin operável em EN.

12. **Notificações in-app e push templates** (3 SP)
   - Tipos de notificação e textos para ambos idiomas.
   - Critério: notificação chega no idioma do usuário.

13. **Cloud Functions: mensagens/e-mails** (5 SP)
   - Internacionalizar `functions/src/helpers/notifications.ts`, `email.ts`, triggers com texto.
   - Critério: e-mail/notificação server-side respeita locale do usuário.

### EPIC 5 - QA, regressão e rollout (8 SP)

14. **Teste funcional bilíngue + smoke** (3 SP)
   - Checklist por fluxo crítico em PT/EN.

15. **Ajustes de layout por expansão de texto** (3 SP)
   - Corrigir overflows e truncamentos.

16. **Rollout controlado + monitoramento** (2 SP)
   - Feature flag para EN (opt-in), logs de erro por locale.

**Total estimado: 68 SP**

---

## Sequenciamento sugerido (2 semanas)

### Semana 1
- Epic 1 completo
- Epic 2 completo
- Início Epic 3 (Marketplace + Learn)

### Semana 2
- Final Epic 3
- Epic 4 completo
- Epic 5 completo

---

## Critérios de aceite da sprint

- Usuário consegue alternar PT-BR/EN e persistir preferência.
- Fluxos críticos traduzidos:
  - cadastro/login/perfil,
  - marketplace/my-store/produtos,
  - cursos/my-courses,
  - mentoria,
  - tickets,
  - admin/atividades.
- Notificações in-app e server-side respeitam locale do usuário.
- Sem regressão de build, typecheck, lint e rotas.

---

## Riscos e mitigação

1. **Escopo textual muito grande**
   - Mitigação: migrar por namespaces e domínios com PRs menores.

2. **Strings em serviços/funções esquecidas**
   - Mitigação: grep global por texto PT hardcoded ao fim de cada EPIC.

3. **Quebra visual por textos maiores em EN**
   - Mitigação: QA visual desktop/mobile + regras de truncamento.

4. **Inconsistência de locale em backend**
   - Mitigação: centralizar resolve de locale por usuário nos helpers de Functions.

---

## Definição de pronto (DoD)

- Catálogos PT-BR/EN versionados e organizados por namespace.
- Nenhum hardcoded crítico remanescente nos módulos do escopo.
- Testes de smoke em PT-BR/EN executados.
- Documentação de como adicionar novas chaves i18n no `README.md`.

---

## Entregáveis

- Infra i18n no app + catálogos.
- Tradução de telas e mensagens dos domínios listados.
- Tradução de templates server-side (notifications/email).
- Checklist de QA bilíngue e guia de manutenção i18n.

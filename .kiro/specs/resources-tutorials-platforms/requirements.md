# Requisitos: Recursos, Tutoriais e Plataformas

## Contexto

A seção "Recursos" será expandida para incluir Tutoriais (vídeos how-to da plataforma) e Plataformas de Empreendedorismo (diretório curado de plataformas externas). A página será renomeada para "Recursos e Tutoriais". Além disso, as páginas públicas do app serão migradas para Server Components para melhorar SEO, performance e reduzir custos de JS no cliente.

O usuário final é não-técnico — a interface deve ser extremamente clara e acessível.

---

## R1: Renomear seção "Recursos" para "Recursos e Tutoriais"

- A rota permanece `/resources` mas o título visível muda para "Recursos e Tutoriais"
- O quick action na home page atualiza o label
- A navegação bottom/sidebar atualiza o label
- Tradução EN-US: "Resources & Tutorials"

## R2: Tabs/Categorias na página de Recursos

A página `/resources` terá 3 abas:
1. **Tutoriais** (tab padrão) — vídeos how-to
2. **Recursos** — materiais para download (funcionalidade existente)
3. **Plataformas** — diretório de plataformas externas

## R3: Tutoriais (Vídeos How-To)

### R3.1: Conteúdo dos Tutoriais
Lista de vídeos tutoriais em PT-BR, cada um com:
- Título
- Descrição curta (1-2 frases)
- URL do vídeo (YouTube embed ou similar)
- Thumbnail/preview
- Categoria (ex: "Loja", "Cursos", "Compras", "Mentoria", "Suporte", "Admin", "Perfil", "Desapega", "Recursos", "Eventos", "Notificações")
- Flag `adminOnly` (para tutoriais de administração)
- Ordem de exibição

### R3.2: Tutoriais Iniciais
1. Como criar uma loja e adicionar produtos
2. Como criar um curso e adicionar módulo/aula
3. Como se matricular e assistir a um curso
4. Experiência de compra: carrinho → WhatsApp do vendedor
5. Solicitação de mentor e de mentorado
6. Abertura de ticket/mediação
7. Administração/moderação (apenas para admins)
8. Perfil: edição, termos, histórico de vendas
9. Desapega: postar item, contato com vendedor
10. Recursos: o que são, como baixar
11. Eventos: como funcionarão
12. Notificações e emails do app

### R3.3: Visibilidade
- Tutoriais com `adminOnly: true` só aparecem para usuários com role `administrador`
- Demais tutoriais visíveis para todos os usuários autenticados

### R3.4: Armazenamento
- Tutoriais são documentos na coleção `tutorials` no Firestore
- Apenas admins podem criar/editar/deletar tutoriais
- Leitura pública para autenticados

## R4: Plataformas de Empreendedorismo

### R4.1: Conteúdo
Diretório curado de plataformas externas, cada uma com:
- Nome (ex: "Sebrae", "Portal do Empreendedor MEI", "Hotmart")
- Descrição curta
- URL externa
- Logo/ícone (opcional)
- Categoria (ex: "Formalização", "Educação", "Vendas Online", "Finanças")
- Ordem de exibição

### R4.2: Plataformas Iniciais (seed)
1. **Sebrae** — Capacitação e consultoria gratuita para empreendedores
2. **Portal do Empreendedor (MEI)** — Formalização como Microempreendedor Individual
3. **Hotmart** — Plataforma para vender produtos digitais
4. **Mercado Livre** — Marketplace para vender produtos físicos
5. **Shopee** — Marketplace com baixo custo de entrada
6. **Canva** — Design gráfico gratuito para marketing
7. **Google Meu Negócio** — Presença online local gratuita
8. **Bling** — Sistema de gestão (ERP) para pequenos negócios
9. **PagSeguro / Mercado Pago** — Soluções de pagamento
10. **RD Station** — Marketing digital e CRM

### R4.3: Armazenamento
- Plataformas são documentos na coleção `platforms` no Firestore
- Apenas admins podem criar/editar/deletar
- Leitura pública

## R5: Migração para Server Components (Páginas Públicas)

### R5.1: Páginas a migrar
- `/` (home/landing)
- `/marketplace` e `/marketplace/[storeId]`
- `/learn` e `/learn/[courseId]`
- `/events`
- `/resources` (nova página com tabs)
- `/mentorship`

### R5.2: Padrão de migração
- Página principal é Server Component (fetch de dados no servidor)
- Componentes interativos (botões, formulários, carrinho) são Client Components importados
- Dados passados como props do server para client components
- Usar `Suspense` boundaries para streaming

### R5.3: Benefícios esperados
- SEO para marketplace e cursos (HTML renderizado no servidor)
- Menor bundle JS no cliente
- Faster First Contentful Paint
- Possibilidade de cache no CDN

## R6: Firestore Rules para novas coleções

```
match /tutorials/{tutorialId} {
  allow read: if isAuthenticated();
  allow create, update, delete: if isAdmin();
}

match /platforms/{platformId} {
  allow read: if true;
  allow create, update, delete: if isAdmin();
}
```

## R7: Indexes para novas coleções

- `tutorials`: `order` ASC
- `platforms`: `category` ASC, `order` ASC

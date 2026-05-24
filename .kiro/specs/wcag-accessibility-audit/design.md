# Documento de Design: Auditoria de Acessibilidade WCAG

## Overview

Este documento descreve as alterações técnicas necessárias para resolver os itens pendentes da auditoria WCAG no aplicativo Mano Empreendedor PWA. As mudanças abrangem: navegação de retorno acessível, contexto geográfico em lojas, simplificação do CourseCard, respeito à preferência de movimento reduzido, indicadores de status com texto, estilos de foco em elementos customizados, e badges de status com texto garantido.

A stack é Next.js 14 (App Router) com Chakra UI v3, Framer Motion e react-icons/lu. Todas as alterações são em componentes client-side (`"use client"`).

## Architecture

```mermaid
graph TD
    A[useReducedMotion Hook] --> B[StoreCard]
    A --> C[Marketplace Page]
    A --> D[Outros MotionBox]
    
    E[Focus Styles Utility] --> F[Interest Chips - Profile]
    E --> G[Tab Buttons - Marketplace]
    E --> H[Back Links]
    
    I[Status Component Refactor] --> J[Todas as páginas com Status]
    
    K[Store Type Update] --> B
    K --> L[Store Detail Page]
```

## Components and Interfaces

### Componente 1: Hook `useReducedMotion`

**Caminho**: `src/hooks/useReducedMotion.ts`

**Propósito**: Detectar a preferência do sistema `prefers-reduced-motion: reduce` e expor um booleano reativo para desabilitar animações.

```typescript
import { useState, useEffect } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    setPrefersReduced(mql.matches);

    const handler = (event: MediaQueryListEvent) => {
      setPrefersReduced(event.matches);
    };

    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return prefersReduced;
}
```

**Responsabilidades**:
- Retornar `true` quando `prefers-reduced-motion: reduce` está ativo
- Reagir a mudanças em tempo real na preferência do sistema
- SSR-safe: inicializa como `false` no servidor

### Componente 2: Utilitário de Focus Styles

**Caminho**: `src/lib/accessibility.ts`

**Propósito**: Exportar objetos de estilo de foco reutilizáveis para elementos interativos customizados (`Box as="button"`).

```typescript
/**
 * Estilos de foco visíveis para elementos interativos customizados.
 * Contraste mínimo de 3:1 contra fundos claros e escuros.
 */
export const focusRingStyle = {
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "blue.500",
    outlineOffset: "2px",
  },
};

/**
 * Variante para elementos sobre fundos escuros (ex: back links sobre imagens).
 */
export const focusRingStyleOnDark = {
  _focusVisible: {
    outline: "2px solid",
    outlineColor: "white",
    outlineOffset: "2px",
    boxShadow: "0 0 0 4px rgba(59, 130, 246, 0.5)",
  },
};
```

**Responsabilidades**:
- Prover estilos de foco consistentes em toda a aplicação
- Garantir contraste mínimo de 3:1 em fundos claros e escuros
- Ser aplicável via spread em props do Chakra UI

### Componente 3: Status Component Refatorado

**Caminho**: `src/components/ui/status.tsx`

**Propósito**: Adicionar texto fallback, `aria-label` e `role="status"` ao componente Status existente.

```typescript
import type { ColorPalette } from "@chakra-ui/react";
import { Status as ChakraStatus } from "@chakra-ui/react";
import * as React from "react";

type StatusValue = "success" | "error" | "warning" | "info";

export interface StatusProps extends ChakraStatus.RootProps {
  value?: StatusValue;
}

const statusMap: Record<StatusValue, ColorPalette> = {
  success: "green",
  error: "red",
  warning: "orange",
  info: "blue",
};

const statusLabelMap: Record<StatusValue, string> = {
  success: "Sucesso",
  error: "Erro",
  warning: "Aviso",
  info: "Info",
};

export const Status = React.forwardRef<HTMLDivElement, StatusProps>(
  function Status(props, ref) {
    const { children, value = "info", ...rest } = props;
    const colorPalette = rest.colorPalette ?? statusMap[value];
    const fallbackLabel = statusLabelMap[value];

    return (
      <ChakraStatus.Root
        ref={ref}
        {...rest}
        colorPalette={colorPalette}
        role="status"
        aria-label={!children ? fallbackLabel : undefined}
      >
        <ChakraStatus.Indicator />
        {children || fallbackLabel}
      </ChakraStatus.Root>
    );
  }
);
```

**Precondições**:
- `value` deve ser um dos valores válidos: "success", "error", "warning", "info"

**Pós-condições**:
- Se `children` não for fornecido, texto fallback visível é renderizado
- `role="status"` sempre presente para tecnologias assistivas
- `aria-label` presente apenas quando não há children (evita redundância)

### Componente 4: StoreCard com Contexto Geográfico

**Caminho**: `src/features/marketplace/components/StoreCard.tsx`

**Alteração no tipo Store** (`src/types/store.ts`):

```typescript
export interface Store {
  // ... campos existentes ...
  region: UDVRegion | "";
  city?: string;    // NOVO
  state?: string;   // NOVO
  // ...
}
```

**Lógica de exibição de localização**:

```typescript
function formatStoreLocation(store: Store): string {
  const { city, state, region } = store;
  
  if (city && state) {
    return region ? `${city}/${state} - ${region}` : `${city}/${state}`;
  }
  
  // Fallback: apenas região (dados legados)
  return region || "";
}
```

**Precondições**:
- `store.region` pode ser string vazia
- `store.city` e `store.state` são opcionais (dados legados podem não ter)

**Pós-condições**:
- Se city e state existem: exibe `"{cidade}/{estado} - {região}"`
- Se city ou state ausentes: exibe apenas `"{região}"`
- Nunca exibe formatação quebrada (barras ou hífens soltos)

### Componente 5: CourseCard Simplificado

**Caminho**: `src/features/learn/components/CourseCard.tsx`

**Alteração**: Remover as estatísticas de módulos e aulas da linha de stats.

Linha de stats atual (5 itens): badge de preço, rating, alunos, módulos, aulas

Linha de stats nova (máx 3 itens): badge de preço, rating (se > 0), alunos (se > 0)

```typescript
{/* Stats row: preço, avaliação, alunos */}
<Flex gap={3} mb={3} flexWrap="wrap" fontSize="xs" color="fg.muted">
    <Badge colorPalette={course.isFree ? "green" : "orange"} borderRadius="full" px={2} py={1} fontSize="xs">
        {course.isFree ? "Grátis" : `Pago · ${formatCurrency(course.price)}`}
    </Badge>
    {course.rating_avg > 0 && (
        <Flex align="center" gap="4px">
            <Icon as={LuStar} boxSize="13px" color="yellow.500" />
            <Text fontWeight="600">{course.rating_avg.toFixed(1)}</Text>
        </Flex>
    )}
    {course.enrollmentCount > 0 && (
        <Flex align="center" gap="4px">
            <Icon as={LuUsers} boxSize="13px" />
            <Text>{course.enrollmentCount} aluno{course.enrollmentCount !== 1 ? "s" : ""}</Text>
        </Flex>
    )}
</Flex>
```

**Pós-condições**:
- Máximo de 3 itens na linha de stats
- Módulos e aulas removidos (o `useMemo` de stats pode ser removido também)
- Imports `LuBookOpen` e `LuVideo` podem ser removidos

### Componente 6: Interest Chips com Semântica ARIA

**Caminho**: `src/app/profile/page.tsx`

**Alteração**: Adicionar `aria-pressed` e estilos de foco aos chips de interesse.

```typescript
<Box
    key={opt.value}
    as="button"
    onClick={(e: React.MouseEvent) => { e.preventDefault(); toggleInterest(opt.value); }}
    aria-pressed={editInterests.includes(opt.value)}
    px="16px"
    py="8px"
    borderRadius="full"
    bg={editInterests.includes(opt.value) ? "brand.primary" : "bg.subtle"}
    color={editInterests.includes(opt.value) ? "white" : "fg.muted"}
    border="1.5px solid"
    borderColor={editInterests.includes(opt.value) ? "brand.primary" : "border.default"}
    fontWeight="600"
    fontSize="xs"
    cursor="pointer"
    transition="all 0.2s"
    _hover={{ borderColor: "brand.primary" }}
    {...focusRingStyle}
>
    {opt.label}
</Box>
```

### Componente 7: Tab Buttons com Semântica ARIA

**Caminho**: `src/app/marketplace/page.tsx`

**Alteração**: Adicionar `role="tablist"` no container, `role="tab"` e `aria-selected` nos botões, e estilos de foco.

```typescript
{/* Tab Selector */}
<Box px={{ base: "16px", md: "16px" }} mt="20px">
    <Flex gap="2" bg="bg.panel" borderRadius="12px" p="8px" role="tablist">
        <Box
            as="button"
            role="tab"
            aria-selected={activeTab === "products"}
            flex="1"
            px="8px"
            py="8px"
            borderRadius="12px"
            bg={activeTab === "products" ? "bg.surface" : "transparent"}
            boxShadow={activeTab === "products" ? "sm" : "none"}
            fontWeight="600"
            fontSize="sm"
            color={activeTab === "products" ? "fg.default" : "fg.muted"}
            cursor="pointer"
            transition="all 0.2s"
            onClick={() => setActiveTab("products")}
            {...focusRingStyle}
        >
            {t("marketplace.tabProducts")}
        </Box>
        <Box
            as="button"
            role="tab"
            aria-selected={activeTab === "stores"}
            flex="1"
            px="8px"
            py="8px"
            borderRadius="12px"
            bg={activeTab === "stores" ? "bg.surface" : "transparent"}
            boxShadow={activeTab === "stores" ? "sm" : "none"}
            fontWeight="600"
            fontSize="sm"
            color={activeTab === "stores" ? "fg.default" : "fg.muted"}
            cursor="pointer"
            transition="all 0.2s"
            onClick={() => setActiveTab("stores")}
            {...focusRingStyle}
        >
            {t("marketplace.tabStores")}
        </Box>
    </Flex>
</Box>
```

### Componente 8: Back Links Acessíveis

**Caminho**: Múltiplas páginas (`marketplace/[storeId]`, `learn/[courseId]`, `desapega/item/[id]`, `mentorship/my-requests`)

**Padrão de implementação** (exemplo marketplace/[storeId]):

```typescript
<Link href="/marketplace" aria-label={t("marketplace.backBtnAriaLabel")}>
    <Flex
        align="center"
        gap="6px"
        bg="rgba(0,0,0,0.3)"
        px="12px"
        py="8px"
        borderRadius="12px"
        color="white"
        cursor="pointer"
        {...focusRingStyleOnDark}
    >
        <Icon as={LuArrowLeft} boxSize="18px" />
        <Text fontSize="sm" fontWeight="500">{t("marketplace.backBtn")}</Text>
    </Flex>
</Link>
```

**Responsabilidades**:
- `aria-label` descritivo indicando o destino (ex: "Voltar para o marketplace")
- Estilo de foco visível com contraste adequado ao fundo
- Padrão visual consistente: ícone de seta + texto descritivo

### Componente 9: MotionBox com Reduced Motion

**Padrão de uso do hook em componentes com animação**:

```typescript
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Dentro do componente:
const prefersReduced = useReducedMotion();

// Para animações de entrada (fadeInUp):
const fadeInUp = prefersReduced
  ? { initial: {}, animate: {} }
  : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

// Para whileHover com movimento:
const hoverEffect = prefersReduced
  ? {}
  : { y: -4, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" };

// Aplicação no MotionBox:
<MotionBox
    whileHover={hoverEffect}
    transition={prefersReduced ? { duration: 0 } : { duration: 0.2 }}
    {...fadeInUp}
>
```

**Precondições**:
- O hook deve ser chamado no nível do componente (regras de hooks)

**Pós-condições**:
- Quando `prefers-reduced-motion: reduce` está ativo: nenhuma animação de translate/opacity
- Efeitos de hover com movimento (translateY) desabilitados
- Transições de `AnimatePresence` renderizam conteúdo sem animação

## Data Models

### Alteração no tipo Store

```typescript
// src/types/store.ts
export interface Store {
  id: string;
  ownerId: string;
  owner: OwnerRef;
  name: string;
  description: string;
  region: UDVRegion | "";
  city?: string;      // NOVO - cidade da loja
  state?: string;     // NOVO - sigla do estado (ex: "SP", "RJ")
  whatsappPhone: string;
  status: StoreStatus;
  // ... demais campos inalterados
}
```

**Regras de Validação**:
- `city` e `state` são opcionais para compatibilidade com dados legados
- `state` deve ser a sigla de 2 caracteres quando presente
- A exibição deve funcionar graciosamente com qualquer combinação de campos presentes/ausentes

## Error Handling

### Cenário 1: Dados de localização ausentes no StoreCard

**Condição**: `store.city` ou `store.state` são `undefined` ou string vazia
**Resposta**: Exibir apenas `store.region` sem formatação adicional
**Recuperação**: Não necessária - é um fallback gracioso para dados legados

### Cenário 2: `window.matchMedia` indisponível (SSR)

**Condição**: Hook `useReducedMotion` executado no servidor
**Resposta**: Retornar `false` (animações habilitadas por padrão)
**Recuperação**: O `useEffect` corrige o valor após hidratação no cliente

### Cenário 3: Status sem value definido

**Condição**: `Status` renderizado sem prop `value`
**Resposta**: Usar valor padrão "info" e exibir texto "Info"
**Recuperação**: Comportamento determinístico, sem erro

## Testing Strategy

### Testes Unitários

- `useReducedMotion`: Testar com mock de `window.matchMedia` retornando `true` e `false`
- `formatStoreLocation`: Testar todas as combinações de city/state/region presentes e ausentes
- `Status` component: Testar renderização com e sem children, verificar presença de `role`, `aria-label` e texto fallback
- Focus styles: Verificar que `_focusVisible` está presente nos elementos interativos

### Testes de Integração

- Renderizar `StoreCard` com dados completos e parciais, verificar output de texto
- Renderizar `CourseCard` e verificar que módulos/aulas não aparecem
- Renderizar Interest Chips e verificar `aria-pressed` muda com clique
- Renderizar Tab Buttons e verificar `role="tab"`, `aria-selected`, e `role="tablist"`

## Performance Considerations

- O hook `useReducedMotion` usa um único `matchMedia` listener por componente. Em páginas com muitos MotionBox (ex: grid de StoreCards), considerar elevar o hook para o componente pai e passar via prop para evitar múltiplos listeners.
- A remoção de módulos/aulas do CourseCard elimina o `useMemo` de stats, reduzindo computação por card.

## Security Considerations

Não aplicável - todas as alterações são puramente de UI/acessibilidade sem impacto em autenticação, autorização ou dados sensíveis.

## Dependencies

- Nenhuma dependência externa nova necessária
- Todas as alterações usam APIs nativas do browser (`matchMedia`) e props existentes do Chakra UI v3
- Framer Motion já suporta condicionais em `initial`/`animate`/`whileHover`

## Correctness Properties

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas do sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer.*

### Property 1: Formatação de localização nunca produz artefatos visuais

*Para qualquer* combinação de valores de `city`, `state` e `region` (incluindo `undefined`, string vazia, e valores válidos), a função `formatStoreLocation` nunca deve produzir strings com barras soltas (`/`), hífens soltos (` - `), ou espaços duplicados.

**Validates: Requirements 2.1, 2.3**

### Property 2: Status sempre tem texto acessível

*Para qualquer* valor válido de `StatusValue` e qualquer combinação de `children` (presente ou ausente), o componente Status sempre renderiza texto visível — seja o children fornecido ou o fallback automático.

**Validates: Requirements 5.1, 5.2, 5.3, 7.1, 7.2**

### Property 3: CourseCard exibe no máximo 3 estatísticas

*Para qualquer* curso com qualquer combinação de `isFree`, `rating_avg`, `enrollmentCount`, `modules` e `lessons`, a linha de estatísticas do CourseCard nunca exibe mais de 3 itens (badge de preço + rating + alunos).

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 4: Reduced motion desabilita todas as animações de movimento

*Para qualquer* componente que usa `useReducedMotion`, quando o hook retorna `true`, nenhuma propriedade de animação deve conter valores de `opacity` diferentes de 1, `y` diferentes de 0, ou `translateY` diferentes de 0.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 5: Elementos interativos customizados possuem atributos ARIA corretos

*Para qualquer* Interest Chip, o valor de `aria-pressed` deve ser igual ao estado booleano de seleção do chip. *Para qualquer* Tab Button, o valor de `aria-selected` deve ser igual ao estado booleano de ativação da aba.

**Validates: Requirements 6.2, 6.4**

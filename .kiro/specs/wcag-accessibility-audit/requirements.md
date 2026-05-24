# Requirements Document

## Introdução

Auditoria de acessibilidade WCAG para o aplicativo Mano Empreendedor PWA. Este documento cobre os itens remanescentes da auditoria: navegação de retorno acessível, contexto geográfico em nomes de região, simplificação de estatísticas do CourseCard, respeito à preferência de movimento reduzido, indicadores de status com texto além de cor, estilos de foco visíveis em elementos interativos customizados, e badges de status com texto.

## Glossário

- **Back_Link**: Componente de navegação de retorno que permite ao usuário voltar à página anterior ou à listagem pai
- **Status_Component**: Componente UI (`src/components/ui/status.tsx`) que renderiza um indicador colorido (dot) junto com texto
- **Interest_Chip**: Botão de seleção de interesses na página de perfil, implementado como `<Box as="button">`
- **Tab_Button**: Botão de alternância de abas no marketplace, implementado como `<Box as="button">`
- **CourseCard**: Componente de card de curso (`src/features/learn/components/CourseCard.tsx`) que exibe informações do curso
- **StoreCard**: Componente de card de loja (`src/features/marketplace/components/StoreCard.tsx`) que exibe informações da loja
- **MotionBox**: Wrapper de animação Framer Motion criado via `motion.create(Box)`
- **Reduced_Motion**: Preferência do sistema operacional (`prefers-reduced-motion`) que indica que o usuário prefere menos animações

## Requisitos

### Requisito 1: Navegação de Retorno Acessível

**User Story:** Como usuário com tecnologia assistiva, quero que os links de navegação de retorno tenham semântica e estilos adequados, para que eu possa identificar e usar a navegação de forma consistente.

#### Critérios de Aceitação

1. WHEN um Back_Link é renderizado em páginas internas (marketplace/[storeId], learn/[courseId], desapega/item/[id], mentorship/my-requests) THEN o Back_Link SHALL incluir um atributo `aria-label` descritivo indicando o destino da navegação
2. WHEN um Back_Link recebe foco via teclado THEN o Back_Link SHALL exibir um estilo de foco visível com contraste mínimo de 3:1 contra o fundo
3. THE Back_Link SHALL utilizar um padrão visual consistente em todas as páginas internas, incluindo ícone de seta e texto descritivo

### Requisito 2: Contexto Geográfico em Nomes de Região

**User Story:** Como usuário, quero ver a cidade e estado junto ao nome da região nas lojas, para que eu possa identificar a localização exata sem ambiguidade.

#### Critérios de Aceitação

1. WHEN o StoreCard exibe a localização de uma loja THEN o StoreCard SHALL mostrar cidade/estado junto ao nome da região no formato "{cidade}/{estado} - {região}"
2. WHEN a página de detalhe da loja (marketplace/[storeId]) exibe a localização THEN a página SHALL mostrar cidade/estado junto ao nome da região
3. IF os dados de cidade ou estado não estiverem disponíveis para uma loja THEN o StoreCard SHALL exibir apenas o nome da região sem formatação quebrada

### Requisito 3: Simplificação de Estatísticas do CourseCard

**User Story:** Como usuário, quero ver apenas as informações mais relevantes do curso no card, para que eu possa tomar decisões rápidas sem sobrecarga visual.

#### Critérios de Aceitação

1. THE CourseCard SHALL exibir no máximo 3 estatísticas principais: badge de preço, avaliação (quando disponível), e contagem de alunos (quando disponível)
2. WHEN o CourseCard é renderizado THEN o CourseCard SHALL omitir as contagens de módulos e aulas da linha de estatísticas
3. WHEN a avaliação ou contagem de alunos for zero THEN o CourseCard SHALL omitir essa estatística, mantendo apenas as disponíveis

### Requisito 4: Respeito à Preferência de Movimento Reduzido

**User Story:** Como usuário com sensibilidade a movimento, quero que as animações sejam desabilitadas quando minha preferência de sistema indica movimento reduzido, para que eu possa usar o aplicativo sem desconforto.

#### Critérios de Aceitação

1. WHILE a preferência `prefers-reduced-motion: reduce` estiver ativa THEN os componentes MotionBox SHALL desabilitar todas as animações de entrada (fadeInUp, opacity, translate)
2. WHILE a preferência `prefers-reduced-motion: reduce` estiver ativa THEN os efeitos `whileHover` com transformações de movimento (translateY) SHALL ser desabilitados
3. WHILE a preferência `prefers-reduced-motion: reduce` estiver ativa THEN o componente AnimatePresence SHALL renderizar conteúdo sem transições animadas

### Requisito 5: Indicadores de Status com Texto Além de Cor

**User Story:** Como usuário com deficiência na percepção de cores, quero que indicadores de status incluam texto descritivo além da cor, para que eu possa entender o estado sem depender apenas da diferenciação cromática.

#### Critérios de Aceitação

1. WHEN o Status_Component é renderizado sem children (texto) THEN o Status_Component SHALL exibir um texto padrão correspondente ao valor do status (ex: "Sucesso", "Erro", "Aviso", "Info")
2. THE Status_Component SHALL incluir um atributo `aria-label` que descreva o status atual quando renderizado apenas com o indicador colorido
3. WHEN o Status_Component é renderizado com children THEN o Status_Component SHALL manter o comportamento atual, exibindo o texto fornecido junto ao indicador

### Requisito 6: Estilos de Foco Visíveis em Elementos Interativos Customizados

**User Story:** Como usuário que navega por teclado, quero que chips de interesse e botões de aba tenham estilos de foco visíveis e semântica adequada, para que eu possa identificar onde estou e interagir com confiança.

#### Critérios de Aceitação

1. WHEN um Interest_Chip recebe foco via teclado THEN o Interest_Chip SHALL exibir um anel de foco visível com contraste mínimo de 3:1
2. THE Interest_Chip SHALL incluir o atributo `aria-pressed` refletindo seu estado de seleção (true/false)
3. WHEN um Tab_Button recebe foco via teclado THEN o Tab_Button SHALL exibir um anel de foco visível com contraste mínimo de 3:1
4. THE Tab_Button SHALL incluir o atributo `role="tab"` e `aria-selected` refletindo seu estado ativo
5. THE container dos Tab_Button SHALL incluir o atributo `role="tablist"` para agrupar semanticamente as abas

### Requisito 7: Badges de Status com Texto Garantido

**User Story:** Como usuário com deficiência visual ou de percepção de cores, quero que todos os badges de status sempre contenham texto descritivo, para que eu não dependa apenas da cor para entender o estado.

#### Critérios de Aceitação

1. WHEN o Status_Component é utilizado em qualquer parte do aplicativo THEN o Status_Component SHALL garantir que texto descritivo esteja sempre presente, seja via children ou via fallback automático
2. IF o Status_Component for renderizado sem children e sem aria-label THEN o Status_Component SHALL gerar automaticamente um texto visível baseado no valor do status
3. THE Status_Component SHALL incluir um `role="status"` para que tecnologias assistivas identifiquem mudanças de estado

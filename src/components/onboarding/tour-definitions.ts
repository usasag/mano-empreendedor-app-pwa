import type { TourStep } from "@/components/onboarding/OnboardingTour";

export const VENDOR_TOUR_ID = "vendor-welcome";
export const BUYER_TOUR_ID = "buyer-welcome";
export const INSTRUCTOR_TOUR_ID = "instructor-welcome";

export const vendorTourSteps: TourStep[] = [
    {
        target: '[data-tour="sidebar-my-store"]',
        mobileTarget: '[data-tour="mobile-profile"]',
        title: "Sua loja começa aqui!",
        body: "Clique em \"Minhas Lojas\" para começar a montar sua loja no Mercado Pró-Familia. É aqui que você vai gerenciar tudo.",
        position: "right",
        route: "/my-store",
    },
    {
        target: '[data-tour="store-name"]',
        title: "Dê um nome à sua loja",
        body: "Escolha um nome que represente bem o seu negócio. Pode ser o nome da sua barraca, marca ou empreendimento.",
        position: "bottom",
    },
    {
        target: '[data-tour="store-goal"]',
        title: "Conte seu objetivo",
        body: "Descreva brevemente o que você vende ou pretende vender. Isso ajuda os compradores a encontrar sua loja.",
        position: "bottom",
    },
    {
        target: '[data-tour="store-categories"]',
        title: "Escolha as categorias",
        body: "Selecione as categorias que melhor descrevem seus produtos. Assim os clientes conseguem filtrar e achar sua loja mais fácil!",
        position: "bottom",
    },
    {
        target: '[data-tour="store-submit"]',
        title: "Envie para análise",
        body: "Depois de preencher tudo, clique aqui para enviar sua loja para aprovação. Um administrador vai revisar e aprovar em breve. Você receberá uma notificação quando estiver aprovada!",
        position: "top",
    },
];

export const buyerTourSteps: TourStep[] = [
    {
        target: '[data-tour="sidebar-marketplace"]',
        mobileTarget: '[data-tour="mobile-marketplace"]',
        title: "Bem-vindo ao Mercado!",
        body: "Aqui é onde você encontra todas as lojas e produtos disponíveis na sua região. Vamos explorar?",
        position: "right",
        route: "/marketplace",
    },
    {
        target: '[data-tour="marketplace-search"]',
        title: "Pesquise produtos",
        body: "Use a barra de pesquisa para encontrar produtos específicos. Pode buscar por nome, categoria ou região.",
        position: "bottom",
    },
    {
        target: '[data-tour="marketplace-filters"]',
        title: "Filtre por região e categoria",
        body: "Use os filtros para ver apenas lojas da sua região ou de categorias que te interessam.",
        position: "bottom",
    },
    {
        target: '[data-tour="sidebar-cart"]',
        mobileTarget: '[data-tour="mobile-cart"]',
        title: "Seu carrinho de compras",
        body: "Quando encontrar algo que gostar, adicione ao carrinho. Aqui você pode revisar tudo e finalizar o pedido pelo WhatsApp!",
        position: "right",
    },
    {
        target: '[data-tour="sidebar-learn"]',
        mobileTarget: '[data-tour="marketplace-search"]',
        title: "Aprenda e cresça",
        body: "Também temos cursos gratuitos e pagos sobre empreendedorismo, gestão e muito mais. Acesse pelo menu \"Aprender\"!",
        position: "right",
    },
];

export const instructorTourSteps: TourStep[] = [
    {
        target: '[data-tour="sidebar-my-courses"]',
        mobileTarget: '[data-tour="mobile-profile"]',
        title: "Seus cursos ficam aqui",
        body: "Clique em \"Meus Cursos\" para criar e gerenciar seus cursos. Vamos criar o primeiro!",
        position: "right",
        route: "/my-courses",
    },
    {
        target: '[data-tour="course-title"]',
        title: "Dê um título ao curso",
        body: "Escolha um título claro e atrativo. Ex: \"Como abrir sua barraca no Mercado\", \"Gestão financeira para pequenos negócios\".",
        position: "bottom",
    },
    {
        target: '[data-tour="course-description"]',
        title: "Descreva o conteúdo",
        body: "Explique o que o aluno vai aprender. Quanto mais detalhes, mais interessados vão se matricular!",
        position: "bottom",
    },
    {
        target: '[data-tour="course-submit"]',
        title: "Envie para análise",
        body: "Assim como as lojas, os cursos passam por uma análise rápida. Você será notificado quando for aprovado!",
        position: "top",
    },
];

// Contextual tours (shown after specific actions)
export const VENDOR_STORE_APPROVED_TOUR_ID = "vendor-store-approved";

export const vendorStoreApprovedSteps: TourStep[] = [
    {
        target: '[data-tour="store-products-tab"]',
        title: "Sua loja foi aprovada! 🎉",
        body: "Agora vamos adicionar produtos! Clique na aba \"Produtos\" para ver a lista.",
        position: "bottom",
    },
    {
        target: '[data-tour="add-product-btn"]',
        title: "Adicione seu primeiro produto",
        body: "Clique aqui para cadastrar um produto. Você vai informar o nome, preço, descrição e fotos.",
        position: "bottom",
    },
    {
        target: '[data-tour="store-settings-tab"]',
        title: "Configure o WhatsApp",
        body: "Não esqueça de configurar o número do WhatsApp nas Configurações. É por lá que os clientes enviam os pedidos!",
        position: "bottom",
    },
];

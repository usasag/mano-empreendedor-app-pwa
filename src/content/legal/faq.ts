import type { AppLocale } from "@/lib/i18n/types";

export interface FAQQuestion {
    q: string;
    a: string;
}

export interface FAQCategory {
    id: "general" | "marketplace" | "courses" | "mentorship" | "bazaar" | "privacy";
    color: string;
    category: string;
    questions: FAQQuestion[];
}

export const faqContent: Record<AppLocale, FAQCategory[]> = {
    "pt-BR": [
        {
            id: "general",
            color: "#3B82F6",
            category: "Geral",
            questions: [
                {
                    q: "O que é o Mercado Pró-Família?",
                    a: "O Mercado Pró-Família é uma plataforma de empreendedorismo e educação desenvolvida para a comunidade da União do Vegetal (UDV). Conectamos vendedores, compradores, instrutores e mentores de todas as Regiões da UDV.",
                },
                {
                    q: "Quem pode usar a plataforma?",
                    a: "A plataforma é destinada exclusivamente a sócios da União do Vegetal (UDV) e seus familiares próximos. Para se cadastrar, você precisa ser sócio da UDV ou familiar próximo e ter pelo menos 18 anos.",
                },
                {
                    q: "A plataforma é gratuita?",
                    a: "Sim. A utilização da plataforma é completamente gratuita. Não cobramos taxas de cadastro, anúncios ou transações.",
                },
            ],
        },
        {
            id: "marketplace",
            color: "#10B981",
            category: "Marketplace e Vendas",
            questions: [
                {
                    q: "Como me tornar um vendedor?",
                    a: "Durante o cadastro, selecione 'Vendedor' como interesse. Caso não tenha selecionado durante o cadastro, você poderá selecionar na edição do seu perfil, na aba 'Editar Perfil'. Após criar sua conta, você poderá cadastrar sua loja em 'Minhas Lojas' no menu do perfil. Sua loja passará por aprovação antes de ficar visível.",
                },
                {
                    q: "Como faço para comprar produtos?",
                    a: "Navegue pelo Marketplace, adicione produtos ao carrinho e envie seu pedido diretamente para o vendedor via WhatsApp. O pagamento e a entrega são acordados diretamente entre você e o vendedor.",
                },
                {
                    q: "A plataforma processa pagamentos?",
                    a: "Não. A plataforma apenas conecta compradores e vendedores. Todos os pagamentos são combinados diretamente entre as partes (PIX, transferência, dinheiro etc.).",
                },
                {
                    q: "Posso vender produtos de qualquer tipo?",
                    a: "Você pode vender produtos que estejam de acordo com a legislação brasileira e os Termos de Uso da plataforma. Produtos ilegais, ofensivos, que violem direitos de terceiros ou que não estejam alinhados com a prática da UDV não são permitidos.",
                },
            ],
        },
        {
            id: "courses",
            color: "#8B5CF6",
            category: "Cursos e Educação",
            questions: [
                {
                    q: "Como me tornar um instrutor?",
                    a: "Durante o cadastro, selecione 'Instrutor' como interesse. Caso não tenha selecionado durante o cadastro, você poderá selecionar na edição do seu perfil, na aba 'Editar Perfil'. Após a aprovação, você poderá criar cursos em 'Meus Cursos' no menu do perfil.",
                },
                {
                    q: "Os cursos são gratuitos?",
                    a: "A definição de preço é feita pelo instrutor. Alguns cursos podem ser gratuitos, outros pagos. Os cursos oferecidos pela Casa da União são sempre gratuitos. Verifique as informações do curso antes de se inscrever.",
                },
                {
                    q: "Como funcionam as inscrições?",
                    a: "Acesse a aba 'Aprender', escolha um curso e clique em 'Inscrever-se'. Após a inscrição, você terá acesso a todos os módulos e aulas do curso.",
                },
            ],
        },
        {
            id: "mentorship",
            color: "#F59E0B",
            category: "Mentoria",
            questions: [
                {
                    q: "O que é o programa de mentoria?",
                    a: "O programa de mentoria conecta empreendedores a mentores experientes da comunidade. Você pode solicitar orientação em áreas específicas de negócio.",
                },
                {
                    q: "Como solicitar uma mentoria?",
                    a: "Acesse a aba 'Mentoria', escolha um mentor disponível e envie sua solicitação. O mentor entrará em contato pelo WhatsApp.",
                },
                {
                    q: "Posso me tornar um mentor?",
                    a: "Sim. Entre em contato com a administração da plataforma para solicitar o perfil de mentor. É necessária experiência comprovada em sua área de atuação.",
                },
            ],
        },
        {
            id: "bazaar",
            color: "#EF4444",
            category: "Desapega",
            questions: [
                {
                    q: "O que é o Desapega?",
                    a: "O Desapega é um marketplace de itens usados dentro da plataforma. Você pode vender produtos que não usa mais para outros membros da comunidade.",
                },
                {
                    q: "Como anunciar um item?",
                    a: "Acesse a aba 'Desapega' e clique em 'Anunciar Item'. Adicione fotos, descrição, preço e categoria. Seu anúncio ficará visível para todos os usuários.",
                },
                {
                    q: "Como funciona o chat do Desapega?",
                    a: "Quando você demonstra interesse em um item, um chat é aberto com o vendedor. Você pode negociar preço, combinar forma de pagamento e entrega diretamente pelo chat.",
                },
            ],
        },
        {
            id: "privacy",
            color: "#14B8A6",
            category: "Privacidade e Segurança",
            questions: [
                {
                    q: "Meus dados estão seguros?",
                    a: "Sim. Utilizamos Firebase (Google Cloud) com criptografia para armazenar seus dados. Seguimos as diretrizes da LGPD (Lei Geral de Proteção de Dados).",
                },
                {
                    q: "Quem pode ver minhas informações?",
                    a: "Seus dados básicos (nome, foto, região) são visíveis para outros usuários. Seu telefone é compartilhado apenas quando você atua como vendedor ou instrutor para contato via WhatsApp.",
                },
                {
                    q: "Posso excluir minha conta?",
                    a: "Sim. Entre em contato com a administração da plataforma para solicitar a exclusão da sua conta. Seus dados serão removidos em até 30 dias, conforme nossa Política de Privacidade.",
                },
                {
                    q: "Vocês vendem meus dados?",
                    a: "Não. Jamais vendemos ou compartilhamos seus dados com terceiros para fins comerciais. Seus dados são utilizados apenas para o funcionamento da plataforma.",
                },
            ],
        },
    ],
    "en-US": [
        {
            id: "general",
            color: "#3B82F6",
            category: "General",
            questions: [
                {
                    q: "What is Mercado Pro-Familia?",
                    a: "Mercado Pro-Familia is an entrepreneurship and education platform built for the Uniao do Vegetal (UDV) community. We connect sellers, buyers, instructors, and mentors across UDV regions.",
                },
                {
                    q: "Who can use the platform?",
                    a: "The platform is intended for UDV members and close family members. To register, you must be a UDV member or close family and be at least 18 years old.",
                },
                {
                    q: "Is the platform free?",
                    a: "Yes. The platform is completely free to use. We do not charge registration, listing, or transaction fees.",
                },
            ],
        },
        {
            id: "marketplace",
            color: "#10B981",
            category: "Marketplace and Sales",
            questions: [
                {
                    q: "How do I become a seller?",
                    a: "During registration, select 'Seller' as an interest. If you did not select it during registration, you can update it in your profile under 'Edit Profile'. After creating your account, you can register your store in 'My Stores'. Your store is reviewed before it becomes visible.",
                },
                {
                    q: "How do I buy products?",
                    a: "Browse the Marketplace, add products to your cart, and send your request directly to the seller via WhatsApp. Payment and delivery are agreed directly between you and the seller.",
                },
                {
                    q: "Does the platform process payments?",
                    a: "No. The platform only connects buyers and sellers. Payments are handled directly between both parties.",
                },
                {
                    q: "Can I sell any type of product?",
                    a: "You can sell products that comply with Brazilian law and the platform Terms of Use. Illegal, offensive, rights-violating, or UDV-misaligned products are not allowed.",
                },
            ],
        },
        {
            id: "courses",
            color: "#8B5CF6",
            category: "Courses and Education",
            questions: [
                {
                    q: "How do I become an instructor?",
                    a: "During registration, select 'Instructor' as an interest. If you did not select it during registration, you can update it in your profile under 'Edit Profile'. After approval, you can create courses in 'My Courses'.",
                },
                {
                    q: "Are courses free?",
                    a: "Course pricing is defined by the instructor. Some courses are free and others are paid. Courses offered by Casa da Uniao are always free.",
                },
                {
                    q: "How do enrollments work?",
                    a: "Open the 'Learn' tab, choose a course, and click 'Enroll'. After enrolling, you can access all modules and lessons.",
                },
            ],
        },
        {
            id: "mentorship",
            color: "#F59E0B",
            category: "Mentorship",
            questions: [
                {
                    q: "What is the mentorship program?",
                    a: "The mentorship program connects entrepreneurs with experienced mentors from the community. You can request guidance in specific business areas.",
                },
                {
                    q: "How do I request mentorship?",
                    a: "Go to the 'Mentorship' tab, choose an available mentor, and send your request. The mentor will contact you via WhatsApp.",
                },
                {
                    q: "Can I become a mentor?",
                    a: "Yes. Contact platform administration to request a mentor profile. Proven experience in your field is required.",
                },
            ],
        },
        {
            id: "bazaar",
            color: "#EF4444",
            category: "Bazaar",
            questions: [
                {
                    q: "What is Desapega?",
                    a: "Desapega is a used-items marketplace inside the platform. You can sell items you no longer use to other community members.",
                },
                {
                    q: "How do I post an item?",
                    a: "Go to the 'Desapega' tab and click 'List Item'. Add photos, description, price, and category. Your listing becomes visible to all users.",
                },
                {
                    q: "How does Desapega chat work?",
                    a: "When you show interest in an item, a chat opens with the seller. You can negotiate price, payment, and delivery directly in chat.",
                },
            ],
        },
        {
            id: "privacy",
            color: "#14B8A6",
            category: "Privacy and Security",
            questions: [
                {
                    q: "Is my data secure?",
                    a: "Yes. We use Firebase (Google Cloud) with encryption to store your data and follow LGPD data protection guidelines.",
                },
                {
                    q: "Who can see my information?",
                    a: "Basic data (name, photo, region) is visible to other users. Your phone number is shared only when you act as seller or instructor for WhatsApp contact.",
                },
                {
                    q: "Can I delete my account?",
                    a: "Yes. Contact platform administration to request account deletion. Your data is removed within up to 30 days according to our Privacy Policy.",
                },
                {
                    q: "Do you sell my data?",
                    a: "No. We never sell or share your data with third parties for commercial purposes. Your data is used only for platform operation.",
                },
            ],
        },
    ],
};

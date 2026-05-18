import type { AppLocale } from "@/lib/i18n/types";

export interface TermsSection {
    title: string;
    intro?: string;
    bullets?: string[];
}

export const termsFullContent: Record<AppLocale, TermsSection[]> = {
    "pt-BR": [
        {
            title: "1. Aceitação dos Termos",
            intro: "Ao acessar e utilizar a plataforma Mercado Pró-Familia (\"Plataforma\"), você concorda com estes Termos de Uso. Se você não concordar com qualquer parte destes termos, não utilize a Plataforma. Estes termos constituem um acordo legal entre você e a Plataforma.",
        },
        {
            title: "2. Descrição da Plataforma",
            intro: "O Mercado Pró-Familia é uma plataforma de empreendedorismo e educação desenvolvida para a comunidade da União do Vegetal (UDV). A Plataforma oferece:",
            bullets: [
                "Marketplace regionalizado para compra e venda de produtos entre membros da comunidade",
                "Plataforma de cursos online ministrados por instrutores da comunidade",
                "Sistema de mentoria para empreendedores",
                "Murais de eventos e recursos educacionais",
                "Marketplace \"Desapega\" para venda de itens usados",
            ],
        },
        {
            title: "3. Elegibilidade",
            intro: "Para utilizar a Plataforma, você deve:",
            bullets: [
                "Ser sócio ou frequentador da União do Vegetal",
                "Ter pelo menos 18 anos de idade ou autorização legal dos responsáveis",
                "Fornecer informações verdadeiras e precisas durante o cadastro",
                "Manter suas informações de cadastro atualizadas",
            ],
        },
        {
            title: "4. Cadastro e Conta",
            intro: "Ao criar uma conta na Plataforma:",
            bullets: [
                "Você é responsável por manter a confidencialidade de suas credenciais de acesso",
                "Você concorda em não compartilhar sua conta com terceiros",
                "Você pode escolher entre os perfis: Comprador, Vendedor e/ou Instrutor",
                "Perfil de Vendedor está sujeito a aprovação pela administração da Plataforma",
                "A Plataforma reserva-se o direito de suspender ou encerrar contas que violem estes termos",
            ],
        },
        {
            title: "5. Responsabilidades do Usuário",
            intro: "Como usuário da Plataforma, você se compromete a:",
            bullets: [
                "Utilizar a Plataforma apenas para fins legais e de acordo com estes Termos",
                "Não publicar conteúdo ofensivo, discriminatório, ilegal ou que viole direitos de terceiros",
                "Respeitar os demais usuários e manter conduta ética nas interações",
                "Não tentar burlar os sistemas de segurança da Plataforma",
                "Reportar conteúdo impróprio ou violações dos Termos à administração",
                "Não publicar quaisquer conteúdos que vão contra os princípios éticos, morais e doutrinários da União do Vegetal.",
            ],
        },
        {
            title: "6. Responsabilidades dos Vendedores",
            intro: "Usuários com perfil de Vendedor adicionalmente concordam que:",
            bullets: [
                "Os produtos anunciados são de sua responsabilidade e devem estar em conformidade com a legislação vigente",
                "As informações dos produtos (preço, descrição, fotos) devem ser verdadeiras e precisas",
                "O atendimento aos compradores deve ser realizado de forma cordial e profissional",
                "O WhatsApp informado deve estar ativo para recebimento de pedidos",
                "A Plataforma não permitirá a oferta ou comercialização de quaisquer produtos ou substâncias ilegais, bem como aqueles legais mas de qualquer teor alcoólico, tabaco e congêneres, que possam causar dependência química ou malefícios à saúde dos usuários, atendendo assim aos princípios da UDV.",
                "A Plataforma não intermediará pagamentos nem será responsável por transações entre usuários",
            ],
        },
        {
            title: "7. Responsabilidades dos Instrutores",
            intro: "Usuários com perfil de Instrutor adicionalmente concordam que:",
            bullets: [
                "Os cursos ofertados devem ter conteúdo original ou devidamente licenciado",
                "As informações do curso devem ser claras e precisas",
                "O material didático não deve violar direitos autorais de terceiros",
                "O instrutor é responsável pela qualidade e adequação do conteúdo oferecido",
                "Cursos, palestras e mentorias ofertadas devem obedecer rigorosamente aos princípios éticos, regimentais e estatutários contidos nos documentos da UDV",
            ],
        },
        {
            title: "8. Propriedade Intelectual",
            bullets: [
                "A marca \"Mercado Pró-Familia\" e todos os elementos visuais da Plataforma são de propriedade exclusiva da Plataforma",
                "O conteúdo publicado pelos usuários (produtos, cursos, fotos) permanece de propriedade do usuário, que concede à Plataforma licença para exibição",
                "O usuário declara possuir os direitos necessários sobre todo o conteúdo que publicar na Plataforma",
            ],
        },
        {
            title: "9. Conteúdo do Usuário",
            bullets: [
                "Você é inteiramente responsável pelo conteúdo que publicar na Plataforma",
                "A Plataforma pode remover conteúdo que viole estes Termos, a seu exclusivo critério",
                "Você concede à Plataforma uma licença não exclusiva para usar, reproduzir e exibir seu conteúdo na Plataforma",
            ],
        },
        {
            title: "10. Avaliações e Reputação",
            bullets: [
                "Usuários podem avaliar lojas, produtos, cursos e mentores",
                "As avaliações devem ser honestas e baseadas em experiências reais",
                "A Plataforma pode remover avaliações consideradas ofensivas ou fraudulentas",
                "A reputação do usuário é calculada com base nas avaliações recebidas",
            ],
        },
        {
            title: "11. Modificações dos Termos",
            intro: "A Plataforma pode modificar estes Termos a qualquer momento. As alterações serão comunicadas através da Plataforma. O uso continuado da Plataforma após as alterações constitui aceitação dos novos termos.",
        },
        {
            title: "12. Limitação de Responsabilidade",
            bullets: [
                "A Plataforma não se responsabiliza por transações realizadas entre usuários",
                "A Plataforma não garante a qualidade dos produtos e serviços oferecidos pelos usuários",
                "A Plataforma não se responsabiliza por danos indiretos, incidentais ou consequentes decorrentes do uso da Plataforma",
                "A Plataforma atua como intermediário e não como parte nas transações entre usuários",
            ],
        },
        {
            title: "13. Encerramento",
            bullets: [
                "Você pode encerrar sua conta a qualquer momento entrando em contato com o suporte",
                "A Plataforma pode suspender ou encerrar contas que violem estes Termos",
                "Após o encerramento, seus dados serão tratados conforme nossa Política de Privacidade",
            ],
        },
        {
            title: "14. Lei Aplicável e Foro",
            intro: "Estes Termos são regidos pelas leis da República Federativa do Brasil. Para dirimir quaisquer controvérsias decorrentes destes Termos, fica eleito o foro da comarca de Brasília/DF.",
        },
        {
            title: "15. Contato",
            intro: "Para dúvidas sobre estes Termos de Uso, entre em contato através da administração da Plataforma.",
        },
    ],
    "en-US": [
        {
            title: "1. Acceptance of Terms",
            intro: "By accessing and using the Mercado Pró-Familia platform (\"Platform\"), you agree to these Terms of Use. If you do not agree with any part of these terms, do not use the Platform. These terms constitute a legal agreement between you and the Platform.",
        },
        {
            title: "2. Platform Description",
            intro: "Mercado Pró-Familia is an entrepreneurship and education platform developed for the União do Vegetal (UDV) community. The Platform offers:",
            bullets: [
                "Regional marketplace for buying and selling products among community members",
                "Online course platform taught by community instructors",
                "Mentorship system for entrepreneurs",
                "Event boards and educational resources",
                "\"Desapega\" marketplace for selling used items",
            ],
        },
        {
            title: "3. Eligibility",
            intro: "To use the Platform, you must:",
            bullets: [
                "Be a member or attendee of União do Vegetal",
                "Be at least 18 years old or have legal authorization from guardians",
                "Provide truthful and accurate information during registration",
                "Keep your registration information up to date",
            ],
        },
        {
            title: "4. Registration and Account",
            intro: "When creating an account on the Platform:",
            bullets: [
                "You are responsible for keeping your access credentials confidential",
                "You agree not to share your account with third parties",
                "You may choose among the profiles: Buyer, Seller and/or Instructor",
                "Seller profile is subject to approval by Platform administration",
                "The Platform reserves the right to suspend or terminate accounts that violate these terms",
            ],
        },
        {
            title: "5. User Responsibilities",
            intro: "As a Platform user, you agree to:",
            bullets: [
                "Use the Platform only for lawful purposes and in accordance with these Terms",
                "Not publish offensive, discriminatory, illegal content, or content that violates third-party rights",
                "Respect other users and maintain ethical conduct in interactions",
                "Not attempt to bypass Platform security systems",
                "Report inappropriate content or violations of the Terms to administration",
                "Not publish any content that goes against the ethical, moral, and doctrinal principles of União do Vegetal.",
            ],
        },
        {
            title: "6. Seller Responsibilities",
            intro: "Users with a Seller profile additionally agree that:",
            bullets: [
                "Listed products are your responsibility and must comply with applicable law",
                "Product information (price, description, photos) must be truthful and accurate",
                "Customer service to buyers must be courteous and professional",
                "The provided WhatsApp number must be active to receive orders",
                "The Platform will not allow the offer or commercialization of any illegal products or substances, as well as legal ones of any alcoholic content, tobacco and similar products, that may cause chemical dependency or harm users' health, thus meeting UDV principles.",
                "The Platform will not intermediate payments and will not be responsible for transactions between users",
            ],
        },
        {
            title: "7. Instructor Responsibilities",
            intro: "Users with an Instructor profile additionally agree that:",
            bullets: [
                "Offered courses must have original or properly licensed content",
                "Course information must be clear and accurate",
                "Teaching materials must not infringe third-party copyrights",
                "The instructor is responsible for the quality and suitability of offered content",
                "Offered courses, lectures, and mentorships must strictly comply with the ethical, regulatory, and statutory principles contained in UDV documents",
            ],
        },
        {
            title: "8. Intellectual Property",
            bullets: [
                "The \"Mercado Pró-Familia\" brand and all visual elements of the Platform are the exclusive property of the Platform",
                "Content published by users (products, courses, photos) remains the user's property, who grants the Platform a license for display",
                "The user declares they hold the necessary rights to all content published on the Platform",
            ],
        },
        {
            title: "9. User Content",
            bullets: [
                "You are solely responsible for content you publish on the Platform",
                "The Platform may remove content that violates these Terms, at its sole discretion",
                "You grant the Platform a non-exclusive license to use, reproduce, and display your content on the Platform",
            ],
        },
        {
            title: "10. Ratings and Reputation",
            bullets: [
                "Users may rate stores, products, courses, and mentors",
                "Ratings must be honest and based on real experiences",
                "The Platform may remove ratings deemed offensive or fraudulent",
                "User reputation is calculated based on received ratings",
            ],
        },
        {
            title: "11. Changes to the Terms",
            intro: "The Platform may modify these Terms at any time. Changes will be communicated through the Platform. Continued use of the Platform after changes constitutes acceptance of the new terms.",
        },
        {
            title: "12. Limitation of Liability",
            bullets: [
                "The Platform is not responsible for transactions carried out between users",
                "The Platform does not guarantee the quality of products and services offered by users",
                "The Platform is not responsible for indirect, incidental, or consequential damages arising from use of the Platform",
                "The Platform acts as an intermediary and not as a party in transactions between users",
            ],
        },
        {
            title: "13. Termination",
            bullets: [
                "You may terminate your account at any time by contacting support",
                "The Platform may suspend or terminate accounts that violate these Terms",
                "After termination, your data will be handled according to our Privacy Policy",
            ],
        },
        {
            title: "14. Governing Law and Jurisdiction",
            intro: "These Terms are governed by the laws of the Federative Republic of Brazil. To settle any disputes arising from these Terms, the Brazilian jurisdiction of Brasília/DF is elected.",
        },
        {
            title: "15. Contact",
            intro: "For questions about these Terms of Use, contact Platform administration.",
        },
    ],
};

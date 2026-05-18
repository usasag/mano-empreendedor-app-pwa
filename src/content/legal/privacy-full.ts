import type { AppLocale } from "@/lib/i18n/types";

export interface PrivacySection {
    title: string;
    intro?: string;
    subTitles?: Array<{ title: string; bullets: string[] }>;
    bullets?: string[];
}

export const privacyFullContent: Record<AppLocale, PrivacySection[]> = {
    "pt-BR": [
        {
            title: "1. Introdução",
            intro: "O Mercado Pró-Familia (\"nós\", \"nosso\" ou \"Plataforma\") está comprometido em proteger sua privacidade. Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações pessoais quando você utiliza nossa Plataforma, em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).",
        },
        {
            title: "2. Controlador de Dados",
            intro: "A Plataforma Mercado Pró-Familia atua como controladora de dados pessoais para os fins da LGPD. Para questões relacionadas ao tratamento de dados pessoais, você pode entrar em contato através da administração da Plataforma.",
        },
        {
            title: "3. Dados Coletados",
            intro: "Coletamos os seguintes dados pessoais:",
            subTitles: [
                {
                    title: "Dados de Cadastro:",
                    bullets: [
                        "Nome completo",
                        "Endereço de e-mail",
                        "Número de telefone",
                        "Região UDV (1ª a 19ª Região)",
                        "Núcleo local (opcional)",
                        "Estado e cidade",
                        "Interesses (comprador, vendedor, instrutor)",
                    ],
                },
                {
                    title: "Dados de Autenticação:",
                    bullets: [
                        "Senha (criptografada)",
                        "Provedor de autenticação (email ou Google)",
                    ],
                },
                {
                    title: "Dados de Conteúdo:",
                    bullets: [
                        "Fotos de perfil",
                        "Fotos de produtos e lojas",
                        "Materiais de cursos",
                        "Mensagens de chat",
                        "Avaliações e comentários",
                    ],
                },
                {
                    title: "Dados de Uso:",
                    bullets: [
                        "Data e hora de criação da conta",
                        "Última atualização do perfil",
                        "Atividades na Plataforma (compras, cursos, interações)",
                    ],
                },
            ],
        },
        {
            title: "4. Finalidades do Tratamento",
            intro: "Seus dados pessoais são tratados para as seguintes finalidades:",
            bullets: [
                "Criar e gerenciar sua conta de usuário",
                "Permitir acesso às funcionalidades da Plataforma",
                "Personalizar sua experiência na Plataforma",
                "Facilitar conexões entre compradores e vendedores da comunidade",
                "Gerenciar cursos e inscrições",
                "Processar solicitações de mentoria",
                "Enviar comunicações relevantes sobre a Plataforma",
                "Garantir a segurança da Plataforma e dos usuários",
                "Cumprir obrigações legais",
            ],
        },
        {
            title: "5. Base Legal para Tratamento",
            intro: "O tratamento de seus dados pessoais é realizado com base nas seguintes hipóteses legais:",
            bullets: [
                "Execução de contrato: Dados necessários para prestação dos serviços da Plataforma",
                "Consentimento: Dados opcionais compartilhados voluntariamente",
                "Legítimo interesse: Melhoria dos serviços e segurança da Plataforma",
                "Obrigação legal: Cumprimento de requisitos regulatórios",
            ],
        },
        {
            title: "6. Compartilhamento de Dados",
            intro: "Seus dados podem ser compartilhados nas seguintes situações:",
            subTitles: [
                {
                    title: "Com Outros Usuários:",
                    bullets: [
                        "Nome e foto para vendedores e instrutores",
                        "Telefone para contato via WhatsApp (quando informado)",
                        "Região para conexões regionais",
                    ],
                },
                {
                    title: "Com Prestadores de Serviços:",
                    bullets: [
                        "Firebase/Google: Autenticação, banco de dados (Firestore) e armazenamento de arquivos (Storage) - servidores localizados nos EUA",
                        "IBGE: API pública para dados de estados e cidades (sem envio de dados pessoais)",
                        "WhatsApp: Links de contato (não armazenamos conversas do WhatsApp)",
                    ],
                },
            ],
        },
        {
            title: "7. Transferência Internacional de Dados",
            intro: "Seus dados são armazenados nos servidores do Firebase (Google Cloud), localizados nos Estados Unidos. Essa transferência é realizada em conformidade com as cláusulas contratuais padrão aprovadas pela Comissão Europeia e outras salvaguardas legais apropriadas.",
        },
        {
            title: "8. Armazenamento e Segurança",
            bullets: [
                "Seus dados são armazenados em servidores seguros do Google Cloud",
                "Utilizamos criptografia para transmissão e armazenamento de dados",
                "Senhas são armazenadas de forma criptografada (hash)",
                "Implementamos controles de acesso baseados em funções (RBAC)",
                "Realizamos backups regulares dos dados",
                "Limitamos o acesso aos dados apenas a pessoal autorizado",
            ],
        },
        {
            title: "9. Retenção de Dados",
            bullets: [
                "Seus dados são mantidos enquanto sua conta estiver ativa",
                "Após solicitação de exclusão de conta, os dados são removidos em até 30 dias",
                "Alguns dados podem ser mantidos por período maior para cumprimento de obrigações legais",
                "Conteúdo público (avaliações, comentários) pode ser mantido de forma anonimizada",
            ],
        },
        {
            title: "10. Seus Direitos (LGPD)",
            intro: "Como titular de dados, você tem os seguintes direitos:",
            bullets: [
                "Confirmação e acesso: Confirmar a existência de tratamento e acessar seus dados",
                "Correção: Solicitar correção de dados incompletos, inexatos ou desatualizados",
                "Anonimização, bloqueio ou eliminação: Para dados desnecessários, excessivos ou tratados em desconformidade",
                "Portabilidade: Solicitar a transferência de seus dados para outro fornecedor",
                "Eliminação: Solicitar a exclusão de seus dados pessoais",
                "Informação: Ser informado sobre compartilhamento de dados com entidades públicas",
                "Revogação do consentimento: Retirar o consentimento a qualquer momento",
                "Oposição: Opor-se ao tratamento quando realizado com base em hipóteses legais diferentes do consentimento",
            ],
        },
        {
            title: "11. Como Exercer Seus Direitos",
            intro: "Para exercer seus direitos, entre em contato com a administração da Plataforma. Responderemos às solicitações em até 15 dias, conforme previsto na LGPD.",
        },
        {
            title: "12. Cookies e Tecnologias Similares",
            bullets: [
                "A Plataforma utiliza cookies essenciais para funcionamento",
                "Utilizamos Firebase Authentication para gerenciamento de sessão",
                "Não utilizamos cookies de terceiros para rastreamento",
                "Você pode gerenciar cookies através das configurações do seu navegador",
            ],
        },
        {
            title: "13. Dados de Menores",
            intro: "A Plataforma é destinada a maiores de 18 anos. Não coletamos intencionalmente dados de menores. Se tomarmos conhecimento de que coletamos dados de menor sem consentimento parental, tomaremos medidas para remover esses dados.",
        },
        {
            title: "14. Alterações nesta Política",
            intro: "Podemos atualizar esta Política de Privacidade periodicamente. Notificaremos sobre alterações significativas através da Plataforma. Recomendamos que você revise esta política regularmente.",
        },
        {
            title: "15. Contato",
            intro: "Para questões sobre esta Política de Privacidade ou para exercer seus direitos, entre em contato com a administração da Plataforma.",
        },
        {
            title: "16. Autoridade Nacional de Proteção de Dados",
            intro: "Se você acredita que seus direitos não foram atendidos, você tem o direito de apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).",
        },
    ],
    "en-US": [
        {
            title: "1. Introduction",
            intro: "Mercado Pró-Familia (\"we\", \"our\", or \"Platform\") is committed to protecting your privacy. This Privacy Policy describes how we collect, use, store, and protect your personal information when you use our Platform, in compliance with the General Data Protection Law (LGPD - Law No. 13,709/2018).",
        },
        {
            title: "2. Data Controller",
            intro: "Mercado Pró-Familia Platform acts as the data controller for purposes of the LGPD. For questions related to personal data processing, you can contact Platform administration.",
        },
        {
            title: "3. Data Collected",
            intro: "We collect the following personal data:",
            subTitles: [
                {
                    title: "Registration Data:",
                    bullets: [
                        "Full name",
                        "Email address",
                        "Phone number",
                        "UDV Region (1st to 19th Region)",
                        "Local nucleus (optional)",
                        "State and city",
                        "Interests (buyer, seller, instructor)",
                    ],
                },
                {
                    title: "Authentication Data:",
                    bullets: [
                        "Password (encrypted)",
                        "Authentication provider (email or Google)",
                    ],
                },
                {
                    title: "Content Data:",
                    bullets: [
                        "Profile photos",
                        "Product and store photos",
                        "Course materials",
                        "Chat messages",
                        "Ratings and comments",
                    ],
                },
                {
                    title: "Usage Data:",
                    bullets: [
                        "Account creation date and time",
                        "Last profile update",
                        "Activities on the Platform (purchases, courses, interactions)",
                    ],
                },
            ],
        },
        {
            title: "4. Processing Purposes",
            intro: "Your personal data is processed for the following purposes:",
            bullets: [
                "Create and manage your user account",
                "Allow access to Platform features",
                "Personalize your experience on the Platform",
                "Facilitate connections between buyers and sellers in the community",
                "Manage courses and enrollments",
                "Process mentorship requests",
                "Send relevant communications about the Platform",
                "Ensure Platform and user security",
                "Comply with legal obligations",
            ],
        },
        {
            title: "5. Legal Basis for Processing",
            intro: "The processing of your personal data is carried out based on the following legal grounds:",
            bullets: [
                "Contract performance: Data required to provide Platform services",
                "Consent: Optional data shared voluntarily",
                "Legitimate interest: Improvement of services and Platform security",
                "Legal obligation: Compliance with regulatory requirements",
            ],
        },
        {
            title: "6. Data Sharing",
            intro: "Your data may be shared in the following situations:",
            subTitles: [
                {
                    title: "With Other Users:",
                    bullets: [
                        "Name and photo for sellers and instructors",
                        "Phone number for WhatsApp contact (when provided)",
                        "Region for regional connections",
                    ],
                },
                {
                    title: "With Service Providers:",
                    bullets: [
                        "Firebase/Google: Authentication, database (Firestore), and file storage (Storage) - servers located in the USA",
                        "IBGE: Public API for state and city data (no personal data sent)",
                        "WhatsApp: Contact links (we do not store WhatsApp conversations)",
                    ],
                },
            ],
        },
        {
            title: "7. International Data Transfer",
            intro: "Your data is stored on Firebase (Google Cloud) servers located in the United States. This transfer is carried out in compliance with standard contractual clauses approved by the European Commission and other appropriate legal safeguards.",
        },
        {
            title: "8. Storage and Security",
            bullets: [
                "Your data is stored on secure Google Cloud servers",
                "We use encryption for data transmission and storage",
                "Passwords are stored in encrypted form (hash)",
                "We implement role-based access controls (RBAC)",
                "We perform regular data backups",
                "We limit data access to authorized personnel only",
            ],
        },
        {
            title: "9. Data Retention",
            bullets: [
                "Your data is kept while your account is active",
                "After account deletion request, data is removed within up to 30 days",
                "Some data may be retained longer to comply with legal obligations",
                "Public content (ratings, comments) may be retained in anonymized form",
            ],
        },
        {
            title: "10. Your Rights (LGPD)",
            intro: "As a data subject, you have the following rights:",
            bullets: [
                "Confirmation and access: Confirm processing exists and access your data",
                "Correction: Request correction of incomplete, inaccurate, or outdated data",
                "Anonymization, blocking, or deletion: For unnecessary, excessive, or unlawfully processed data",
                "Portability: Request transfer of your data to another provider",
                "Deletion: Request deletion of your personal data",
                "Information: Be informed about data sharing with public entities",
                "Withdrawal of consent: Revoke consent at any time",
                "Opposition: Object to processing when based on legal grounds other than consent",
            ],
        },
        {
            title: "11. How to Exercise Your Rights",
            intro: "To exercise your rights, contact Platform administration. We will respond to requests within up to 15 days, as provided by LGPD.",
        },
        {
            title: "12. Cookies and Similar Technologies",
            bullets: [
                "The Platform uses essential cookies for operation",
                "We use Firebase Authentication for session management",
                "We do not use third-party cookies for tracking",
                "You can manage cookies through your browser settings",
            ],
        },
        {
            title: "13. Minors' Data",
            intro: "The Platform is intended for users over 18 years old. We do not intentionally collect data from minors. If we become aware that we collected minor data without parental consent, we will take steps to remove such data.",
        },
        {
            title: "14. Changes to This Policy",
            intro: "We may update this Privacy Policy periodically. We will notify significant changes through the Platform. We recommend reviewing this policy regularly.",
        },
        {
            title: "15. Contact",
            intro: "For questions about this Privacy Policy or to exercise your rights, contact Platform administration.",
        },
        {
            title: "16. National Data Protection Authority",
            intro: "If you believe your rights were not met, you have the right to file a complaint with the National Data Protection Authority (ANPD).",
        },
    ],
};

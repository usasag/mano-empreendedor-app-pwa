"use client";

import { Box, Flex, Text, Icon, Heading, Accordion } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuCircleHelp, LuStore, LuBookOpen, LuUsers, LuShield, LuCreditCard } from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useColorMode } from "@/components/ui/color-mode";

const MotionBox = motion.create(Box);

const faqData = [
    {
        category: "Geral",
        icon: LuCircleHelp,
        color: "#3B82F6",
        questions: [
            {
                q: "O que é o Mercado Pro-família?",
                a: "O Mercado Pro-família é uma plataforma de empreendedorismo e educação desenvolvida para a comunidade da União do Vegetal (UDV). Conectamos vendedores, compradores, instrutores e mentores de todas as Regiões da UDV."
            },
            {
                q: "Quem pode usar a plataforma?",
                a: "A plataforma é destinada exclusivamente a membros da União do Vegetal (UDV) e seus familiares próximos. Para se cadastrar, você precisa ser membro da UDV ou familiar próximo e ter pelo menos 18 anos."
            },
            {
                q: "A plataforma é gratuita?",
                a: "Sim! A utilização da plataforma é completamente gratuita. Não cobramos taxas de cadastro, anúncios ou transações."
            }
        ]
    },
    {
        category: "Marketplace e Vendas",
        icon: LuStore,
        color: "#10B981",
        questions: [
            {
                q: "Como me tornar um vendedor?",
                a: "Durante o cadastro, selecione 'Vendedor' como interesse. Caso não tenha selecionado durante o cadastro, você poderá selecionar na edição do seu perfil, na aba \"Editar Perfil\". Após criar sua conta, você poderá cadastrar sua loja em 'Minhas Lojas' no menu do perfil. Sua loja passará por aprovação antes de ficar visível."
            },
            {
                q: "Como faço para comprar produtos?",
                a: "Navegue pelo Marketplace, adicione produtos ao carrinho e envie seu pedido diretamente para o vendedor via WhatsApp. O pagamento e a entrega são acordados diretamente entre você e o vendedor."
            },
            {
                q: "A plataforma processa pagamentos?",
                a: "Não. A plataforma apenas conecta compradores e vendedores. Todos os pagamentos são combinados diretamente entre as partes (PIX, transferência, dinheiro, etc.)."
            },
            {
                q: "Posso vender produtos de qualquer tipo?",
                a: "Você pode vender produtos que estejam de acordo com a legislação brasileira e os Termos de Uso da plataforma. Produtos ilegais, ofensivos, que violem direitos de terceiros, ou que não estejam alinhados com a prática da UDV também não são permitidos."
            }
        ]
    },
    {
        category: "Cursos e Educação",
        icon: LuBookOpen,
        color: "#8B5CF6",
        questions: [
            {
                q: "Como me tornar um instrutor?",
                a: "Durante o cadastro, selecione 'Instrutor' como interesse. Caso não tenha selecionado durante o cadastro, você poderá selecionar na edição do seu perfil, na aba \"Editar Perfil\". Após a aprovação, você poderá criar cursos em 'Meus Cursos' no menu do perfil."
            },
            {
                q: "Os cursos são gratuitos?",
                a: "A definição de preço é feita pelo instrutor. Alguns cursos podem ser gratuitos, outros pagos. Os cursos oferecidos pela Casa da União são sempre gratuitos. Verifique as informações do curso antes de se inscrever."
            },
            {
                q: "Como funcionam as inscrições?",
                a: "Acesse a aba 'Aprender', escolha um curso e clique em 'Inscrever-se'. Após a inscrição, você terá acesso a todos os módulos e aulas do curso."
            }
        ]
    },
    {
        category: "Mentoria",
        icon: LuUsers,
        color: "#F59E0B",
        questions: [
            {
                q: "O que é o programa de mentoria?",
                a: "O programa de mentoria conecta empreendedores a mentores experientes da comunidade. Você pode solicitar orientação em áreas específicas de negócio."
            },
            {
                q: "Como solicitar uma mentoria?",
                a: "Acesse a aba 'Mentoria', escolha um mentor disponível e envie sua solicitação. O mentor entrará em contato pelo WhatsApp."
            },
            {
                q: "Posso me tornar um mentor?",
                a: "Sim! Entre em contato com a administração da plataforma para solicitar o perfil de mentor. É necessário experiência comprovada em sua área de atuação."
            }
        ]
    },
    {
        category: "Desapega",
        icon: LuStore,
        color: "#EF4444",
        questions: [
            {
                q: "O que é o Desapega?",
                a: "O Desapega é um marketplace de itens usados dentro da plataforma. Você pode vender produtos que não usa mais para outros membros da comunidade."
            },
            {
                q: "Como anunciar um item?",
                a: "Acesse a aba 'Desapega' e clique em 'Anunciar Item'. Adicione fotos, descrição, preço e categoria. Seu anúncio ficará visível para todos os usuários."
            },
            {
                q: "Como funciona o chat do Desapega?",
                a: "Quando você demonstra interesse em um item, um chat é aberto com o vendedor. Você pode negociar preço, combinarm forma de pagamento e entrega diretamente pelo chat."
            }
        ]
    },
    {
        category: "Privacidade e Segurança",
        icon: LuShield,
        color: "#14B8A6",
        questions: [
            {
                q: "Meus dados estão seguros?",
                a: "Sim! Utilizamos Firebase (Google Cloud) com criptografia para armazenar seus dados. Seguimos todas as diretrizes da LGPD (Lei Geral de Proteção de Dados)."
            },
            {
                q: "Quem pode ver minhas informações?",
                a: "Seus dados básicos (nome, foto, região) são visíveis para outros usuários. Seu telefone é compartilhado apenas quando você atua como vendedor ou instrutor para contato via WhatsApp."
            },
            {
                q: "Posso excluir minha conta?",
                a: "Sim. Entre em contato com a administração da plataforma para solicitar a exclusão da sua conta. Seus dados serão removidos em até 30 dias, conforme nossa Política de Privacidade."
            },
            {
                q: "Vocês vendem meus dados?",
                a: "Não! Jamais vendemos ou compartilhamos seus dados com terceiros para fins comerciais. Seus dados são utilizados apenas para o funcionamento da plataforma."
            }
        ]
    }
];

export default function FAQPage() {
    const { colorMode } = useColorMode();
    const router = useRouter();

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)"
                px="24px"
                pt="48px"
                pb="32px"
                color="white"
            >
                <Box
                    as="button"
                    onClick={() => router.back()}
                    bg="transparent"
                    border="none"
                    cursor="pointer"
                    _hover={{ opacity: 1 }}
                >
                    <Flex align="center" gap="6px" mb="16px" opacity={0.85}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            Voltar
                        </Text>
                    </Flex>
                </Box>
                <Flex align="center" gap="12px">
                    <Icon as={LuCircleHelp} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        Perguntas Frequentes
                    </Heading>
                </Flex>
                <Text fontSize="sm" opacity={0.8} mt="8px">
                    Tire suas dúvidas sobre a plataforma
                </Text>
            </MotionBox>

            <MotionBox
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                maxW="800px"
                mx="auto"
                px="24px"
                py="32px"
            >
                <Flex direction="column" gap="24px">
                    {faqData.map((category, catIndex) => (
                        <MotionBox
                            key={category.category}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + catIndex * 0.05 }}
                            bg="bg.surface"
                            borderRadius="20px"
                            p="20px"
                            boxShadow="card"
                        >
                            <Flex align="center" gap="12px" mb="16px">
                                <Flex
                                    w="40px"
                                    h="40px"
                                    borderRadius="12px"
                                    bg={`${category.color}15`}
                                    align="center"
                                    justify="center"
                                >
                                    <Icon as={category.icon} boxSize="20px" color={category.color} />
                                </Flex>
                                <Heading fontSize="md" fontWeight="700" color="fg.default">
                                    {category.category}
                                </Heading>
                            </Flex>

                            <Accordion.Root collapsible multiple variant="enclosed">
                                {category.questions.map((item, qIndex) => (
                                    <Accordion.Item key={qIndex} value={`${catIndex}-${qIndex}`} border="none" mb="8px">
                                        <Accordion.ItemTrigger
                                            bg="bg.panel"
                                            borderRadius="12px"
                                            px="16px"
                                            py="12px"
                                            _hover={{ bg: "bg.subtle" }}
                                            _expanded={{ bg: "bg.subtle", borderRadius: "12px 12px 0 0" }}
                                        >
                                            <Text fontSize="sm" fontWeight="600" color="fg.default" textAlign="left">
                                                {item.q}
                                            </Text>
                                            <Accordion.ItemIndicator />
                                        </Accordion.ItemTrigger>
                                        <Accordion.ItemContent
                                            bg="bg.panel"
                                            borderRadius="0 0 12px 12px"
                                            px="16px"
                                            pb="12px"
                                        >
                                            <Text fontSize="sm" color="fg.muted" lineHeight="1.7">
                                                {item.a}
                                            </Text>
                                        </Accordion.ItemContent>
                                    </Accordion.Item>
                                ))}
                            </Accordion.Root>
                        </MotionBox>
                    ))}

                    <Box bg="bg.surface" borderRadius="20px" p="20px" boxShadow="card">
                        <Flex align="center" gap="12px" mb="12px">
                            <Icon as={LuCreditCard} boxSize="20px" color="fg.muted" />
                            <Heading fontSize="md" fontWeight="700" color="fg.default">
                                Documentos Legais
                            </Heading>
                        </Flex>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            Para mais informações sobre termos e privacidade, acesse nossos documentos:
                        </Text>
                        <Flex gap="12px" flexWrap="wrap">
                            <Link href="/termos">
                                <Box
                                    as="span"
                                    px="16px"
                                    py="10px"
                                    borderRadius="full"
                                    bg="brand.primary"
                                    color="white"
                                    fontWeight="600"
                                    fontSize="sm"
                                    cursor="pointer"
                                    _hover={{ opacity: 0.9 }}
                                >
                                    Termos de Uso
                                </Box>
                            </Link>
                            <Link href="/privacidade">
                                <Box
                                    as="span"
                                    px="16px"
                                    py="10px"
                                    borderRadius="full"
                                    bg="brand.secondary"
                                    color="white"
                                    fontWeight="600"
                                    fontSize="sm"
                                    cursor="pointer"
                                    _hover={{ opacity: 0.9 }}
                                >
                                    Política de Privacidade
                                </Box>
                            </Link>
                        </Flex>
                    </Box>

                    <Box bg="bg.surface" borderRadius="20px" p="20px" boxShadow="card">
                        <Text fontSize="sm" color="fg.muted" textAlign="center">
                            Não encontrou o que procurava? Entre em contato com a administração da plataforma.
                        </Text>
                    </Box>
                </Flex>
            </MotionBox>
        </Box>
    );
}

"use client";

import { Box, Flex, Text, Icon, Heading } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuFileText } from "react-icons/lu";
import { useRouter } from "next/navigation";

const MotionBox = motion.create(Box);

export default function TermosPage() {
    const router = useRouter();

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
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
                    <Icon as={LuFileText} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        Termos de Uso
                    </Heading>
                </Flex>
                <Text fontSize="sm" opacity={0.8} mt="8px">
                    Última atualização: Fevereiro de 2026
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
                <Box bg="bg.surface" borderRadius="20px" p="24px" boxShadow="card">
                    <Flex direction="column" gap="20px">
                        <Section title="1. Aceitação dos Termos">
                            Ao acessar e utilizar a plataforma Mercado Pró-Familia (&quot;Plataforma&quot;), você concorda com estes Termos de Uso. Se você não concordar com qualquer parte destes termos, não utilize a Plataforma. Estes termos constituem um acordo legal entre você e a Plataforma.
                        </Section>

                        <Section title="2. Descrição da Plataforma">
                            O Mercado Pró-Familia é uma plataforma de empreendedorismo e educação desenvolvida para a comunidade da União do Vegetal (UDV). A Plataforma oferece:
                            <Bullet>Marketplace regionalizado para compra e venda de produtos entre membros da comunidade</Bullet>
                            <Bullet>Plataforma de cursos online ministrados por instrutores da comunidade</Bullet>
                            <Bullet>Sistema de mentoria para empreendedores</Bullet>
                            <Bullet>Murais de eventos e recursos educacionais</Bullet>
                            <Bullet>Marketplace &quot;Desapega&quot; para venda de itens usados</Bullet>
                        </Section>

                        <Section title="3. Elegibilidade">
                            Para utilizar a Plataforma, você deve:
                            <Bullet>Ser sócio ou frequentador da União do Vegetal</Bullet>
                            <Bullet>Ter pelo menos 18 anos de idade ou autorização legal dos responsáveis</Bullet>
                            <Bullet>Fornecer informações verdadeiras e precisas durante o cadastro</Bullet>
                            <Bullet>Manter suas informações de cadastro atualizadas</Bullet>
                        </Section>

                        <Section title="4. Cadastro e Conta">
                            <Text mb={2}>Ao criar uma conta na Plataforma:</Text>
                            <Bullet>Você é responsável por manter a confidencialidade de suas credenciais de acesso</Bullet>
                            <Bullet>Você concorda em não compartilhar sua conta com terceiros</Bullet>
                            <Bullet>Você pode escolher entre os perfis: Comprador, Vendedor e/ou Instrutor</Bullet>
                            <Bullet>Perfil de Vendedor está sujeito a aprovação pela administração da Plataforma</Bullet>
                            <Bullet>A Plataforma reserva-se o direito de suspender ou encerrar contas que violem estes termos</Bullet>
                        </Section>

                        <Section title="5. Responsabilidades do Usuário">
                            Como usuário da Plataforma, você se compromete a:
                            <Bullet>Utilizar a Plataforma apenas para fins legais e de acordo com estes Termos</Bullet>
                            <Bullet>Não publicar conteúdo ofensivo, discriminatório, ilegal ou que viole direitos de terceiros</Bullet>
                            <Bullet>Respeitar os demais usuários e manter conduta ética nas interações</Bullet>
                            <Bullet>Não tentar burlar os sistemas de segurança da Plataforma</Bullet>
                            <Bullet>Reportar conteúdo impróprio ou violações dos Termos à administração</Bullet>
                            <Bullet>Não publicar quaisquer conteúdos que vão contra os princípios éticos, morais e doutrinários da União do Vegetal.</Bullet>
                        </Section>

                        <Section title="6. Responsabilidades dos Vendedores">
                            Usuários com perfil de Vendedor adicionalmente concordam que:
                            <Bullet>Os produtos anunciados são de sua responsabilidade e devem estar em conformidade com a legislação vigente</Bullet>
                            <Bullet>As informações dos produtos (preço, descrição, fotos) devem ser verdadeiras e precisas</Bullet>
                            <Bullet>O atendimento aos compradores deve ser realizado de forma cordial e profissional</Bullet>
                            <Bullet>O WhatsApp informado deve estar ativo para recebimento de pedidos</Bullet>
                            <Bullet>A Plataforma não permitirá a oferta ou comercialização de quaisquer produtos ou substâncias ilegais, bem como aqueles legais mas de qualquer teor alcoólico, tabaco e congêneres, que possam causar dependência química ou malefícios à saúde dos usuários, atendendo assim aos princípios da UDV.</Bullet>
                            <Bullet>A Plataforma não intermediará pagamentos nem será responsável por transações entre usuários</Bullet>
                        </Section>

                        <Section title="7. Responsabilidades dos Instrutores">
                            Usuários com perfil de Instrutor adicionalmente concordam que:
                            <Bullet>Os cursos ofertados devem ter conteúdo original ou devidamente licenciado</Bullet>
                            <Bullet>As informações do curso devem ser claras e precisas</Bullet>
                            <Bullet>O material didático não deve violar direitos autorais de terceiros</Bullet>
                            <Bullet>O instrutor é responsável pela qualidade e adequação do conteúdo oferecido</Bullet>
                            <Bullet>Cursos, palestras e mentorias ofertadas devem obedecer rigorosamente aos princípios éticos, regimentais e estatutários contidos nos documentos da UDV</Bullet>
                        </Section>

                        <Section title="8. Propriedade Intelectual">
                            <Bullet>A marca &quot;Mercado Pró-Familia&quot; e todos os elementos visuais da Plataforma são de propriedade exclusiva da Plataforma</Bullet>
                            <Bullet>O conteúdo publicado pelos usuários (produtos, cursos, fotos) permanece de propriedade do usuário, que concede à Plataforma licença para exibição</Bullet>
                            <Bullet>O usuário declara possuir os direitos necessários sobre todo o conteúdo que publicar na Plataforma</Bullet>
                        </Section>

                        <Section title="9. Conteúdo do Usuário">
                            <Bullet>Você é inteiramente responsável pelo conteúdo que publicar na Plataforma</Bullet>
                            <Bullet>A Plataforma pode remover conteúdo que viole estes Termos, a seu exclusivo critério</Bullet>
                            <Bullet>Você concede à Plataforma uma licença não exclusiva para usar, reproduzir e exibir seu conteúdo na Plataforma</Bullet>
                        </Section>

                        <Section title="10. Avaliações e Reputação">
                            <Bullet>Usuários podem avaliar lojas, produtos, cursos e mentores</Bullet>
                            <Bullet>As avaliações devem ser honestas e baseadas em experiências reais</Bullet>
                            <Bullet>A Plataforma pode remover avaliações consideradas ofensivas ou fraudulentas</Bullet>
                            <Bullet>A reputação do usuário é calculada com base nas avaliações recebidas</Bullet>
                        </Section>

                        <Section title="11. Modificações dos Termos">
                            A Plataforma pode modificar estes Termos a qualquer momento. As alterações serão comunicadas através da Plataforma. O uso continuado da Plataforma após as alterações constitui aceitação dos novos termos.
                        </Section>

                        <Section title="12. Limitação de Responsabilidade">
                            <Bullet>A Plataforma não se responsabiliza por transações realizadas entre usuários</Bullet>
                            <Bullet>A Plataforma não garante a qualidade dos produtos e serviços oferecidos pelos usuários</Bullet>
                            <Bullet>A Plataforma não se responsabiliza por danos indiretos, incidentais ou consequentes decorrentes do uso da Plataforma</Bullet>
                            <Bullet>A Plataforma atua como intermediário e não como parte nas transações entre usuários</Bullet>
                        </Section>

                        <Section title="13. Encerramento">
                            <Bullet>Você pode encerrar sua conta a qualquer momento entrando em contato com o suporte</Bullet>
                            <Bullet>A Plataforma pode suspender ou encerrar contas que violem estes Termos</Bullet>
                            <Bullet>Após o encerramento, seus dados serão tratados conforme nossa Política de Privacidade</Bullet>
                        </Section>

                        <Section title="14. Lei Aplicável e Foro">
                            Estes Termos são regidos pelas leis da República Federativa do Brasil. Para dirimir quaisquer controvérsias decorrentes destes Termos, fica eleito o foro da comarca de Fortaleza/CE.
                        </Section>

                        <Section title="15. Contato">
                            Para dúvidas sobre estes Termos de Uso, entre em contato através da administração da Plataforma.
                        </Section>

                        <Box mt="24px" pt="20px" borderTop="1px solid" borderColor="border.default">
                            <Text fontSize="xs" color="fg.muted" textAlign="center">
                                Mercado Pró-Familia — Plataforma de Empreendedorismo e Educação
                            </Text>
                        </Box>
                    </Flex>
                </Box>
            </MotionBox>
        </Box>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <Box>
            <Heading as="h2" fontSize="md" fontWeight="700" color="fg.default" mb="8px">
                {title}
            </Heading>
            <Text fontSize="sm" color="fg.muted" lineHeight="1.7">
                {children}
            </Text>
        </Box>
    );
}

function Bullet({ children }: { children: React.ReactNode }) {
    return (
        <Flex as="li" gap="8px" align="flex-start" fontSize="sm" color="fg.muted" lineHeight="1.7" mt="4px">
            <Text color="brand.primary" fontWeight="700">•</Text>
            <Text>{children}</Text>
        </Flex>
    );
}

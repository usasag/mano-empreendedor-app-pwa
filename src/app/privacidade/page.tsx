"use client";

import { Box, Flex, Text, Icon, Heading } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuShield } from "react-icons/lu";
import { useRouter } from "next/navigation";

const MotionBox = motion.create(Box);

export default function PrivacidadePage() {
    const router = useRouter();

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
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
                    <Icon as={LuShield} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        Política de Privacidade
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
                        <Section title="1. Introdução">
                            O Mercado Pró-Familia (&quot;nós&quot;, &quot;nosso&quot; ou &quot;Plataforma&quot;) está comprometido em proteger sua privacidade. Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações pessoais quando você utiliza nossa Plataforma, em conformidade com a Lei Geral de Proteção de Dados (LG
                        </Section>

                        <Section title="2. Controlador de Dados">
                            A Plataforma Mercado Pró-Familia atua como controladora de dados pessoais para os fins da LGPD. Para questões relacionadas ao tratamento de dados pessoais, você pode entrar em contato através da administração da Plataforma.
                        </Section>

                        <Section title="3. Dados Coletados">
                            Coletamos os seguintes dados pessoais:
                            <SubTitle>Dados de Cadastro:</SubTitle>
                            <Bullet>Nome completo (displayName)</Bullet>
                            <Bullet>Endereço de e-mail</Bullet>
                            <Bullet>Número de telefone</Bullet>
                            <Bullet>Região UDV (1ª a 19ª Região)</Bullet>
                            <Bullet>Núcleo local (opcional)</Bullet>
                            <Bullet>Estado e cidade</Bullet>
                            <Bullet>Interesses (comprador, vendedor, instrutor)</Bullet>
                            
                            <SubTitle>Dados de Autenticação:</SubTitle>
                            <Bullet>Senha (criptografada)</Bullet>
                            <Bullet>Provedor de autenticação (email ou Google)</Bullet>
                            
                            <SubTitle>Dados de Conteúdo:</SubTitle>
                            <Bullet>Fotos de perfil</Bullet>
                            <Bullet>Fotos de produtos e lojas</Bullet>
                            <Bullet>Materiais de cursos</Bullet>
                            <Bullet>Mensagens de chat</Bullet>
                            <Bullet>Avaliações e comentários</Bullet>
                            
                            <SubTitle>Dados de Uso:</SubTitle>
                            <Bullet>Data e hora de criação da conta</Bullet>
                            <Bullet>Última atualização do perfil</Bullet>
                            <Bullet>Atividades na Plataforma (compras, cursos, interações)</Bullet>
                        </Section>

                        <Section title="4. Finalidades do Tratamento">
                            Seus dados pessoais são tratados para as seguintes finalidades:
                            <Bullet>Criar e gerenciar sua conta de usuário</Bullet>
                            <Bullet>Permitir acesso às funcionalidades da Plataforma</Bullet>
                            <Bullet>Personalizar sua experiência na Plataforma</Bullet>
                            <Bullet>Facilitar conexões entre compradores e vendedores da comunidade</Bullet>
                            <Bullet>Gerenciar cursos e inscrições</Bullet>
                            <Bullet>Processar solicitações de mentoria</Bullet>
                            <Bullet>Enviar comunicações relevantes sobre a Plataforma</Bullet>
                            <Bullet>Garantir a segurança da Plataforma e dos usuários</Bullet>
                            <Bullet>Cumprir obrigações legais</Bullet>
                        </Section>

                        <Section title="5. Base Legal para Tratamento">
                            O tratamento de seus dados pessoais é realizado com base nas seguintes hipóteses legais:
                            <Bullet><strong>Execução de contrato:</strong> Dados necessários para prestação dos serviços da Plataforma</Bullet>
                            <Bullet><strong>Consentimento:</strong> Dados opcionais compartilhados voluntariamente</Bullet>
                            <Bullet><strong>Legítimo interesse:</strong> Melhoria dos serviços e segurança da Plataforma</Bullet>
                            <Bullet><strong>Obrigação legal:</strong> Cumprimento de requisitos regulatórios</Bullet>
                        </Section>

                        <Section title="6. Compartilhamento de Dados">
                            Seus dados podem ser compartilhados nas seguintes situações:
                            <SubTitle>Com Outros Usuários:</SubTitle>
                            <Bullet>Nome e foto para vendedores e instrutores</Bullet>
                            <Bullet>Telefone para contato via WhatsApp (quando informado)</Bullet>
                            <Bullet>Região para conexões regionais</Bullet>
                            
                            <SubTitle>Com Prestadores de Serviços:</SubTitle>
                            <Bullet><strong>Firebase/Google:</strong> Autenticação, banco de dados (Firestore) e armazenamento de arquivos (Storage) - servidores localizados nos EUA</Bullet>
                            <Bullet><strong>IBGE:</strong> API pública para dados de estados e cidades (sem envio de dados pessoais)</Bullet>
                            <Bullet><strong>WhatsApp:</strong> Links de contato (não armazenamos conversas do WhatsApp)</Bullet>
                        </Section>

                        <Section title="7. Transferência Internacional de Dados">
                            Seus dados são armazenados nos servidores do Firebase (Google Cloud), localizados nos Estados Unidos. Essa transferência é realizada em conformidade com as cláusulas contratuais padrão aprovadas pela Comissão Europeia e outras salvaguardas legais apropriadas.
                        </Section>

                        <Section title="8. Armazenamento e Segurança">
                            <Bullet>Seus dados são armazenados em servidores seguros do Google Cloud</Bullet>
                            <Bullet>Utilizamos criptografia para transmissão e armazenamento de dados</Bullet>
                            <Bullet>Senhas são armazenadas de forma criptografada (hash)</Bullet>
                            <Bullet>Implementamos controles de acesso baseados em funções (RBAC)</Bullet>
                            <Bullet>Realizamos backups regulares dos dados</Bullet>
                            <Bullet>Limitamos o acesso aos dados apenas a pessoal autorizado</Bullet>
                        </Section>

                        <Section title="9. Retenção de Dados">
                            <Bullet>Seus dados são mantidos enquanto sua conta estiver ativa</Bullet>
                            <Bullet>Após solicitação de exclusão de conta, os dados são removidos em até 30 dias</Bullet>
                            <Bullet>Alguns dados podem ser mantidos por período maior para cumprimento de obrigações legais</Bullet>
                            <Bullet>Conteúdo público (avaliações, comentários) pode ser mantido de forma anonimizada</Bullet>
                        </Section>

                        <Section title="10. Seus Direitos (LGPD)">
                            Como titular de dados, você tem os seguintes direitos:
                            <Bullet><strong>Confirmação e acesso:</strong> Confirmar a existência de tratamento e acessar seus dados</Bullet>
                            <Bullet><strong>Correção:</strong> Solicitar correção de dados incompletos, inexatos ou desatualizados</Bullet>
                            <Bullet><strong>Anonimização, bloqueio ou eliminação:</strong> Para dados desnecessários, excessivos ou tratados em desconformidade</Bullet>
                            <Bullet><strong>Portabilidade:</strong> Solicitar a transferência de seus dados para outro fornecedor</Bullet>
                            <Bullet><strong>Eliminação:</strong> Solicitar a exclusão de seus dados pessoais</Bullet>
                            <Bullet><strong>Informação:</strong> Ser informado sobre compartilhamento de dados com entidades públicas</Bullet>
                            <Bullet><strong>Revogação do consentimento:</strong> Retirar o consentimento a qualquer momento</Bullet>
                            <Bullet><strong>Oposição:</strong> Opor-se ao tratamento quando realizado com base em hipóteses legais diferentes do consentimento</Bullet>
                        </Section>

                        <Section title="11. Como Exercer Seus Direitos">
                            Para exercer seus direitos, entre em contato com a administração da Plataforma. Responderemos às solicitações em até 15 dias, conforme previsto na LGPD.
                        </Section>

                        <Section title="12. Cookies e Tecnologias Similares">
                            <Bullet>A Plataforma utiliza cookies essenciais para funcionamento</Bullet>
                            <Bullet>Utilizamos Firebase Authentication para gerenciamento de sessão</Bullet>
                            <Bullet>Não utilizamos cookies de terceiros para rastreamento</Bullet>
                            <Bullet>Você pode gerenciar cookies através das configurações do seu navegador</Bullet>
                        </Section>

                        <Section title="13. Dados de Menores">
                            A Plataforma é destinada a maiores de 18 anos. Não coletamos intencionalmente dados de menores. Se tomarmos conhecimento de que coletamos dados de menor sem consentimento parental, tomaremos medidas para remover esses dados.
                        </Section>

                        <Section title="14. Alterações nesta Política">
                            Podemos atualizar esta Política de Privacidade periodicamente. Notificaremos sobre alterações significativas através da Plataforma. Recomendamos que você revise esta política regularmente.
                        </Section>

                        <Section title="15. Contato">
                            Para questões sobre esta Política de Privacidade ou para exercer seus direitos, entre em contato com a administração da Plataforma.
                        </Section>

                        <Section title="16. Autoridade Nacional de Proteção de Dados">
                            Se você acredita que seus direitos não foram atendidos, você tem o direito de apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).
                        </Section>

                        <Box mt="24px" pt="20px" borderTop="1px solid" borderColor="border.default">
                            <Text fontSize="xs" color="fg.muted" textAlign="center">
                                Mercado Pró-Familia — Plataforma de Empreendedorismo e Educação<br />
                                Em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018)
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

function SubTitle({ children }: { children: React.ReactNode }) {
    return (
        <Text fontSize="sm" fontWeight="600" color="fg.default" mt="12px" mb="4px">
            {children}
        </Text>
    );
}

function Bullet({ children }: { children: React.ReactNode }) {
    return (
        <Flex as="li" gap="8px" align="flex-start" fontSize="sm" color="fg.muted" lineHeight="1.7" mt="4px">
            <Text color="brand.secondary" fontWeight="700">•</Text>
            <Text>{children}</Text>
        </Flex>
    );
}

"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Box,
    Button,
    Flex,
    Icon,
    Input,
    Spinner,
    Text,
    Textarea,
    VStack,
} from "@chakra-ui/react";
import { LuHeart, LuMessageCircle, LuPhone, LuStar, LuSend } from "react-icons/lu";
import {
    DialogRoot,
    DialogContent,
    DialogBody,
    DialogFooter,
    DialogActionTrigger,
    DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Avatar } from "@/components/ui/avatar";
import { MentorProfile } from "@/types/mentorship";
import { createMentorshipRequest } from "../services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { useReviewsStore } from "@/features/reviews/store";
import { useEffect } from "react";

const log = createLogger("mentorship.request-modal");

const schema = z.object({
    message: z.string().min(20, "A mensagem deve ser mais detalhada (mínimo 20 caracteres)"),
    contactInfo: z.string().min(5, "Informe um contato válido (Email ou WhatsApp)"),
});

type FormData = z.infer<typeof schema>;

interface RequestMentorshipModalProps {
    mentor: MentorProfile;
    menteeId: string;
    menteeName: string;
    isOpen: boolean;
    onClose: () => void;
}

export const RequestMentorshipModal = ({
    mentor,
    menteeId,
    menteeName,
    isOpen,
    onClose,
}: RequestMentorshipModalProps) => {
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<FormData>({
        resolver: zodResolver(schema) as never,
    });

    const { stats, loading: loadingStats, fetchStats } = useReviewsStore();

    useEffect(() => {
        if (isOpen && mentor.id) {
            fetchStats(mentor.id, "mentor");
        }
    }, [isOpen, mentor.id, fetchStats]);

    const onSubmit = async (data: FormData) => {
        try {
            await createMentorshipRequest({
                mentorId: mentor.id,
                mentorName: mentor.displayName,
                menteeId,
                menteeName,
                message: data.message,
                contactInfo: data.contactInfo,
            });

            toaster.create({
                title: "Solicitação enviada! 🎉",
                description: `${mentor.displayName} receberá sua mensagem em breve.`,
                type: "success",
            });

            reset();
            onClose();
        } catch (error) {
            log.error("Error creating mentorship request:", error);
            toaster.create({
                title: "Erro ao enviar solicitação",
                description: "Tente novamente mais tarde.",
                type: "error",
            });
        }
    };

    return (
        <DialogRoot open={isOpen} onOpenChange={(e) => !e.open && onClose()} placement="center">
            <DialogContent maxW="lg" borderRadius="2xl" boxShadow="2xl" overflow="hidden">
                {/* Colorful header with mentor info */}
                <Box
                    bg="linear-gradient(135deg, #F97316 0%, #EC4899 100%)"
                    px="6"
                    pt="8"
                    pb="6"
                    textAlign="center"
                >
                    <Flex
                        w="72px"
                        h="72px"
                        borderRadius="full"
                        border="3px solid white"
                        mx="auto"
                        mb="3"
                        overflow="hidden"
                    >
                        <Avatar
                            size="xl"
                            src={mentor.photoURL}
                            name={mentor.displayName}
                            w="100%"
                            h="100%"
                        />
                    </Flex>
                    <Text fontSize="lg" fontWeight="800" color="white">
                        Solicitar Mentoria
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.900" mt="1">
                        com <strong>{mentor.displayName}</strong>
                    </Text>

                    {/* Rating badge */}
                    {loadingStats ? (
                        <Flex justify="center" mt="3">
                            <Spinner size="xs" color="white" />
                        </Flex>
                    ) : stats && stats.rating_count > 0 ? (
                        <Flex
                            align="center"
                            justify="center"
                            gap="6px"
                            mt="3"
                            bg="whiteAlpha.200"
                            borderRadius="full"
                            px="12px"
                            py="4px"
                            display="inline-flex"
                        >
                            <Icon as={LuStar} boxSize="14px" color="yellow.300" />
                            <Text fontSize="sm" fontWeight="700" color="white">
                                {stats.rating_avg.toFixed(1)}
                            </Text>
                            <Text fontSize="xs" color="whiteAlpha.800">
                                ({stats.rating_count} avaliaç{stats.rating_count === 1 ? "ão" : "ões"})
                            </Text>
                        </Flex>
                    ) : (
                        <Flex align="center" justify="center" gap="4px" mt="3">
                            <Icon as={LuHeart} boxSize="12px" color="whiteAlpha.800" />
                            <Text fontSize="xs" color="whiteAlpha.800">
                                Novo na plataforma
                            </Text>
                        </Flex>
                    )}
                </Box>

                <DialogBody px="6" py="5">
                    <Box
                        colorPalette="blue" bg="colorPalette.subtle"
                        borderRadius="xl"
                        p="4"
                        mb="5"
                        border="1px solid"
                        borderColor="colorPalette.muted"
                    >
                        <Flex align="center" gap="2" mb="1">
                            <Icon as={LuMessageCircle} boxSize="14px" color="blue.500" />
                            <Text fontSize="sm" fontWeight="600" color="fg.default">
                                Dica
                            </Text>
                        </Flex>
                        <Text fontSize="xs" color="blue.600" lineHeight="1.5">
                            Explique seus objetivos e como o mentor {mentor.displayName} pode te ajudar. Quanto mais contexto, melhor a mentoria!
                        </Text>
                    </Box>

                    <form id="request-mentorship-form" onSubmit={handleSubmit(onSubmit)}>
                        <VStack gap="5" align="stretch">
                            <Field
                                label={
                                    <Flex align="center" gap="2">
                                        <Icon as={LuMessageCircle} boxSize="14px" color="brand.primary" />
                                        <Text fontWeight="600">Sua mensagem</Text>
                                    </Flex>
                                }
                                invalid={!!errors.message}
                                errorText={errors.message?.message as string}
                                required
                            >
                                <Textarea
                                    {...register("message")}
                                    placeholder="Olá! Gostaria de ajuda com meu negócio de... Meu principal desafio é..."
                                    borderRadius="xl"
                                    p="4"
                                    minH="120px"
                                    bg="bg.subtle"
                                    border="1px solid"
                                    borderColor="border.default"
                                    _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                />
                            </Field>

                            <Field
                                label={
                                    <Flex align="center" gap="2">
                                        <Icon as={LuPhone} boxSize="14px" color="brand.primary" />
                                        <Text fontWeight="600">Seu contato</Text>
                                    </Flex>
                                }
                                invalid={!!errors.contactInfo}
                                errorText={errors.contactInfo?.message as string}
                                helperText="WhatsApp ou email para o mentor entrar em contato"
                                required
                            >
                                <Input
                                    {...register("contactInfo")}
                                    placeholder="(11) 99999-9999 ou email@exemplo.com"
                                    borderRadius="xl"
                                    px="4"
                                    py="3"
                                    bg="bg.subtle"
                                    border="1px solid"
                                    borderColor="border.default"
                                    _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                />
                            </Field>
                        </VStack>
                    </form>
                </DialogBody>

                <DialogFooter px="6" pb="6" pt="2" gap="3">
                    <DialogActionTrigger asChild>
                        <Button variant="outline" borderRadius="xl" px="5" onClick={onClose}>
                            Cancelar
                        </Button>
                    </DialogActionTrigger>
                    <Button
                        type="submit"
                        form="request-mentorship-form"
                        loading={isSubmitting}
                        bg="brand.primary"
                        color="white"
                        borderRadius="xl"
                        px="6"
                        _hover={{ bg: "brand.primary.dark" }}
                    >
                        <Icon as={LuSend} mr="2" />
                        Enviar Solicitação
                    </Button>
                </DialogFooter>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    );
};

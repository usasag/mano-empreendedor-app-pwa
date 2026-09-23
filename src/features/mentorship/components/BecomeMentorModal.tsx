"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Box,
    Button,
    Flex,
    Icon,
    Input,
    Text,
    Textarea,
    VStack,
} from "@chakra-ui/react";
import {
    DialogRoot,
    DialogTrigger,
    DialogContent,
    DialogBody,
    DialogFooter,
    DialogActionTrigger,
    DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { LuHandshake, LuSparkles, LuBriefcase, LuClock, LuLinkedin, LuPenLine } from "react-icons/lu";
import { UDVRegion } from "@/types/user";
import { useMentorshipStore } from "../store";
import { createMentorProfile } from "../services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";

const log = createLogger("mentorship.become-mentor");

const schema = z.object({
    bio: z.string().min(10, "A biografia deve ter pelo menos 10 caracteres"),
    expertise: z.string().min(3, "Informe suas áreas de especialidade separadas por vírgula"),
    yearsOfExperience: z.coerce.number().min(0, "A experiência não pode ser negativa"),
    availability: z.string().min(3, "Informe sua disponibilidade"),
    linkedinUrl: z.string().optional().or(z.literal("")),
});

type FormData = z.infer<typeof schema>;

interface BecomeMentorModalProps {
    userId: string;
    userRegion: UDVRegion;
    userDisplayName: string;
    userPhotoURL?: string;
    onSuccess?: () => void;
}

export const BecomeMentorModal = ({
    userId,
    userRegion,
    userDisplayName,
    userPhotoURL,
    onSuccess,
}: BecomeMentorModalProps) => {
    const [open, setOpen] = useState(false);
    const { fetchMentors } = useMentorshipStore();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<FormData>({
        resolver: zodResolver(schema) as never,
    });

    const onSubmit = async (data: FormData) => {
        try {
            await createMentorProfile(userId, {
                displayName: userDisplayName,
                photoURL: userPhotoURL,
                region: userRegion,
                bio: data.bio,
                expertise: data.expertise.split(",").map((s) => s.trim()).filter(Boolean),
                yearsOfExperience: data.yearsOfExperience,
                availability: data.availability,
                linkedin: data.linkedinUrl || undefined,
            });

            toaster.create({
                title: "Perfil criado!",
                description: "Você agora é um mentor. Bem-vindo à rede de mentorias!",
                type: "success",
            });

            setOpen(false);
            reset();
            fetchMentors(userRegion);
            onSuccess?.();
        } catch (error) {
            log.error("Error creating mentor profile:", error);
            toaster.create({
                title: "Erro ao criar perfil",
                description: "Tente novamente mais tarde.",
                type: "error",
            });
        }
    };

    return (
        <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
            <DialogTrigger asChild>
                <Button colorPalette="blue" borderRadius="12px" size="lg" width="full">
                    Quero ser Mentor
                </Button>
            </DialogTrigger>
            <DialogContent
                maxW="lg"
                w="full"
                mx="4"
                borderRadius="2xl"
                boxShadow="2xl"
                overflow="hidden"
            >
                {/* Colorful header */}
                <Box
                    bg="linear-gradient(135deg, #3B82F6 0%, #14B8A6 100%)"
                    px="6"
                    pt="8"
                    pb="6"
                    textAlign="center"
                >
                    <Flex
                        w="64px"
                        h="64px"
                        borderRadius="full"
                        bg="whiteAlpha.200"
                        align="center"
                        justify="center"
                        mx="auto"
                        mb="4"
                    >
                        <Icon as={LuHandshake} boxSize="32px" color="white" />
                    </Flex>
                    <Text fontSize="xl" fontWeight="800" color="white">
                        Tornar-se Mentor
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.800" mt="2" maxW="360px" mx="auto">
                        Compartilhe sua experiência e ajude outros empreendedores da comunidade a crescer.
                    </Text>
                </Box>

                <DialogBody px="6" py="5">
                    <form id="become-mentor-form" onSubmit={handleSubmit(onSubmit)}>
                        <VStack gap="5" align="stretch">
                            <Field
                                label={
                                    <Flex align="center" gap="2">
                                        <Icon as={LuPenLine} boxSize="14px" color="brand.primary" />
                                        <Text fontWeight="600">Sua história</Text>
                                    </Flex>
                                }
                                invalid={!!errors.bio}
                                errorText={errors.bio?.message as string}
                                required
                            >
                                <Textarea
                                    {...register("bio")}
                                    placeholder="Conte um pouco sobre sua trajetória empreendedora, o que te motiva e como você pode ajudar..."
                                    borderRadius="xl"
                                    p="4"
                                    minH="100px"
                                    bg="bg.subtle"
                                    border="1px solid"
                                    borderColor="border.default"
                                    _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                />
                            </Field>

                            <Field
                                label={
                                    <Flex align="center" gap="2">
                                        <Icon as={LuSparkles} boxSize="14px" color="brand.primary" />
                                        <Text fontWeight="600">Especialidades</Text>
                                    </Flex>
                                }
                                invalid={!!errors.expertise}
                                errorText={errors.expertise?.message as string}
                                helperText="Separe por vírgula. Ex: Marketing, Vendas, Gestão"
                                required
                            >
                                <Input
                                    {...register("expertise")}
                                    placeholder="Marketing, Vendas, Gestão..."
                                    borderRadius="xl"
                                    px="4"
                                    py="3"
                                    bg="bg.subtle"
                                    border="1px solid"
                                    borderColor="border.default"
                                    _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                />
                            </Field>

                            <Flex gap="4" direction={{ base: "column", sm: "row" }}>
                                <Field
                                    label={
                                        <Flex align="center" gap="2">
                                            <Icon as={LuBriefcase} boxSize="14px" color="brand.primary" />
                                            <Text fontWeight="600">Experiência (anos)</Text>
                                        </Flex>
                                    }
                                    invalid={!!errors.yearsOfExperience}
                                    errorText={errors.yearsOfExperience?.message as string}
                                    required
                                >
                                    <Input
                                        type="number"
                                        {...register("yearsOfExperience")}
                                        placeholder="ex.: 10"
                                        borderRadius="xl"
                                        px="4"
                                        py="3"
                                        bg="bg.subtle"
                                        border="1px solid"
                                        borderColor="border.default"
                                        _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                    />
                                </Field>

                                <Field
                                    label={
                                        <Flex align="center" gap="2">
                                            <Icon as={LuClock} boxSize="14px" color="brand.primary" />
                                            <Text fontWeight="600">Disponibilidade</Text>
                                        </Flex>
                                    }
                                    invalid={!!errors.availability}
                                    errorText={errors.availability?.message as string}
                                    required
                                >
                                    <Input
                                        {...register("availability")}
                                        placeholder="Noites, fins de semana..."
                                        borderRadius="xl"
                                        px="4"
                                        py="3"
                                        bg="bg.subtle"
                                        border="1px solid"
                                        borderColor="border.default"
                                        _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                    />
                                </Field>
                            </Flex>

                            <Field
                                label={
                                    <Flex align="center" gap="2">
                                        <Icon as={LuLinkedin} boxSize="14px" color="brand.primary" />
                                        <Text fontWeight="600">LinkedIn</Text>
                                        <Text fontSize="xs" color="fg.muted" fontWeight="400">(opcional)</Text>
                                    </Flex>
                                }
                                invalid={!!errors.linkedinUrl}
                                errorText={errors.linkedinUrl?.message as string}
                            >
                                <Input
                                    {...register("linkedinUrl")}
                                    placeholder="https://linkedin.com/in/seu-perfil"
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
                        <Button variant="outline" borderRadius="xl" px="5">
                            Cancelar
                        </Button>
                    </DialogActionTrigger>
                    <Button
                        type="submit"
                        form="become-mentor-form"
                        loading={isSubmitting}
                        bg="brand.primary"
                        color="white"
                        borderRadius="xl"
                        px="6"
                        _hover={{ bg: "brand.primary.dark" }}
                    >
                        <Icon as={LuHandshake} mr="2" />
                        Confirmar e Publicar
                    </Button>
                </DialogFooter>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    );
};

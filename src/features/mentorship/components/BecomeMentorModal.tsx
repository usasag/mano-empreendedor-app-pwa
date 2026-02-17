"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Button,
    Input,
    Textarea,
    VStack,
} from "@chakra-ui/react";
import {
    DialogRoot,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogBody,
    DialogFooter,
    DialogActionTrigger,
    DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { BrazilRegion } from "@/types/user";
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
    userRegion: BrazilRegion;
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
                description: "Você agora é um mentor.",
                type: "success",
            });

            setOpen(false);
            reset();
            fetchMentors(userRegion); // Refresh list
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
        <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)}>
            <DialogTrigger asChild>
                <Button colorPalette="blue" size="lg" width="full">
                    Quero ser Mentor
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Tornar-se Mentor</DialogTitle>
                </DialogHeader>
                <DialogBody pb="4">
                    <form id="become-mentor-form" onSubmit={handleSubmit(onSubmit)}>
                        <VStack gap="4" align="stretch">
                            <Field
                                label="Biografia"
                                invalid={!!errors.bio}
                                errorText={errors.bio?.message as string}
                                required
                            >
                                <Textarea
                                    {...register("bio")}
                                    placeholder="Conte um pouco sobre sua trajetória..."
                                />
                            </Field>

                            <Field
                                label="Especialidades (separadas por vírgula)"
                                invalid={!!errors.expertise}
                                errorText={errors.expertise?.message as string}
                                required
                            >
                                <Input
                                    {...register("expertise")}
                                    placeholder="Marketing, Vendas, Gestão..."
                                />
                            </Field>

                            <Field
                                label="Anos de Experiência"
                                invalid={!!errors.yearsOfExperience}
                                errorText={errors.yearsOfExperience?.message as string}
                                required
                            >
                                <Input
                                    type="number"
                                    {...register("yearsOfExperience")}
                                />
                            </Field>

                            <Field
                                label="Disponibilidade"
                                invalid={!!errors.availability}
                                errorText={errors.availability?.message as string}
                                required
                            >
                                <Input
                                    {...register("availability")}
                                    placeholder="Ex: Segundas à noite, Fins de semana"
                                />
                            </Field>

                             <Field
                                label="LinkedIn (Opcional)"
                                invalid={!!errors.linkedinUrl}
                                errorText={errors.linkedinUrl?.message as string}
                            >
                                <Input
                                    {...register("linkedinUrl")}
                                    placeholder="https://linkedin.com/in/..."
                                />
                            </Field>
                        </VStack>
                    </form>
                </DialogBody>
                <DialogFooter>
                    <DialogActionTrigger asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogActionTrigger>
                    <Button
                        type="submit"
                        form="become-mentor-form"
                        loading={isSubmitting}
                        colorPalette="blue"
                    >
                        Confirmar
                    </Button>
                </DialogFooter>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    );
};

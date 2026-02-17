"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Button,
    Textarea,
    VStack,
    Input,
    Text,
} from "@chakra-ui/react";
import {
    DialogRoot,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogBody,
    DialogFooter,
    DialogActionTrigger,
    DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { MentorProfile } from "@/types/mentorship";
import { createMentorshipRequest } from "../services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";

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
                title: "Solicitação enviada!",
                description: `Sua solicitação para ${mentor.displayName} foi enviada.`,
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
        <DialogRoot open={isOpen} onOpenChange={(e) => !e.open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Solicitar Mentoria com {mentor.displayName}</DialogTitle>
                </DialogHeader>
                <DialogBody pb="4">
                    <Text fontSize="sm" color="fg.muted" mb="4">
                        Explique por que você gostaria da mentoria e como {mentor.displayName} pode te ajudar.
                    </Text>
                    <form id="request-mentorship-form" onSubmit={handleSubmit(onSubmit)}>
                        <VStack gap="4" align="stretch">
                            <Field
                                label="Mensagem"
                                invalid={!!errors.message}
                                errorText={errors.message?.message as string}
                                required
                            >
                                <Textarea
                                    {...register("message")}
                                    placeholder="Olá, gostaria de ajuda com..."
                                    rows={4}
                                />
                            </Field>

                            <Field
                                label="Seu Contato (WhatsApp ou Email)"
                                invalid={!!errors.contactInfo}
                                errorText={errors.contactInfo?.message as string}
                                required
                            >
                                <Input
                                    {...register("contactInfo")}
                                    placeholder="(11) 99999-9999 ou email@exemplo.com"
                                />
                            </Field>
                        </VStack>
                    </form>
                </DialogBody>
                <DialogFooter>
                    <DialogActionTrigger asChild>
                        <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    </DialogActionTrigger>
                    <Button
                        type="submit"
                        form="request-mentorship-form"
                        loading={isSubmitting}
                        colorPalette="blue"
                    >
                        Enviar Solicitação
                    </Button>
                </DialogFooter>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    );
};

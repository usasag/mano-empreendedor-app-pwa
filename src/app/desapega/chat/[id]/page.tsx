"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Button, Input, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuSend,
    LuUsers,
    LuLoader,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import {
    getChatMessages,
    subscribeToChatMessages,
    sendChatMessage,
    joinChatGroup,
    leaveChatGroup,
    markMessagesAsRead,
} from "@/features/desapega/services";
import type { DesapegaChatMessage } from "@/types";
import { toaster } from "@/components/ui/toaster";

const MotionBox = motion.create(Box);

export default function DesapegaChatPage() {
    const params = useParams();
    const router = useRouter();
    const { profile } = useAuthStore();
    const [messages, setMessages] = useState<DesapegaChatMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [joined, setJoined] = useState(false);
    const [chatName, setChatName] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const chatGroupId = params.id as string;

    useEffect(() => {
        loadMessages();
        
        const unsubscribe = subscribeToChatMessages(chatGroupId, (msgs) => {
            setMessages(msgs);
            if (profile && joined) {
                markMessagesAsRead(chatGroupId, profile.uid);
            }
        });

        return () => unsubscribe();
    }, [chatGroupId, profile?.uid, joined]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const loadMessages = async () => {
        try {
            const msgs = await getChatMessages(chatGroupId);
            setMessages(msgs);
            if (msgs.length > 0) {
                setChatName(`Chat ${chatGroupId}`);
            }
        } catch {
            toaster.error({ title: "Erro ao carregar mensagens" });
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async () => {
        if (!profile) return;
        
        try {
            await joinChatGroup(chatGroupId, profile.uid, profile.displayName, profile.photoURL);
            setJoined(true);
            toaster.success({ title: "Você entrou no grupo!" });
        } catch {
            toaster.error({ title: "Erro ao entrar no grupo" });
        }
    };

    const handleSend = async () => {
        if (!newMessage.trim() || !profile || sending) return;

        setSending(true);
        try {
            await sendChatMessage(
                chatGroupId,
                profile.uid,
                profile.displayName,
                profile.photoURL,
                newMessage.trim()
            );
            setNewMessage("");
            inputRef.current?.focus();
        } catch {
            toaster.error({ title: "Erro ao enviar mensagem" });
        } finally {
            setSending(false);
        }
    };

    const formatTime = (date: Date) => {
        return new Intl.DateTimeFormat("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
        }).format(date);
    };

    if (!profile) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">Faça login para acessar o chat</Text>
            </Box>
        );
    }

    return (
        <Box minH="100dvh" bg="bg.canvas" display="flex" flexDirection="column">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="bg.surface"
                px="16px"
                pt="48px"
                pb="16px"
                borderBottom="1px solid"
                borderColor="border.default"
                flexShrink={0}
            >
                <Flex align="center" gap="12px">
                    <Link href="/desapega">
                        <Flex align="center" gap="6px" opacity={0.7}>
                            <Icon as={LuArrowLeft} boxSize="20px" />
                        </Flex>
                    </Link>
                    <Box flex="1">
                        <Text fontWeight="700" color="fg.default" lineClamp={1}>
                            {chatName || "Desapega UDV"}
                        </Text>
                        <Flex align="center" gap="4px">
                            <Icon as={LuUsers} boxSize="14px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted">
                                Grupo de vendas
                            </Text>
                        </Flex>
                    </Box>
                </Flex>
            </MotionBox>

            {/* Messages Area */}
            <Box flex="1" overflow="hidden" position="relative">
                {loading ? (
                    <Flex justify="center" align="center" h="100%">
                        <Icon as={LuLoader} boxSize="32px" color="fg.muted" className="animate-spin" />
                    </Flex>
                ) : !joined ? (
                    <Flex direction="column" justify="center" align="center" h="100%" p="24px">
                        <Icon as={LuUsers} boxSize="64px" color="fg.muted" mb="16px" />
                        <Text fontWeight="600" color="fg.default" mb="8px">
                            Entre no grupo para participar
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mb="24px" textAlign="center">
                            Ao entrar, você poderá ver e enviar mensagens
                        </Text>
                        <Button
                            bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
                            color="white"
                            px="32px"
                            py="14px"
                            borderRadius="14px"
                            fontWeight="700"
                            onClick={handleJoin}
                        >
                            Entrar no Grupo
                        </Button>
                    </Flex>
                ) : messages.length === 0 ? (
                    <Flex justify="center" align="center" h="100%">
                        <Text color="fg.muted">Nenhuma mensagem ainda</Text>
                    </Flex>
                ) : (
                    <Box h="100%" overflowY="auto" px="16px" py="12px">
                        {messages.map((msg) => {
                            const isOwn = msg.senderId === profile?.uid;
                            return (
                                <Flex
                                    key={msg.id}
                                    justify={isOwn ? "flex-end" : "flex-start"}
                                    mb="12px"
                                >
                                    <Flex
                                        direction="column"
                                        maxW="80%"
                                        align={isOwn ? "flex-end" : "flex-start"}
                                    >
                                        {!isOwn && (
                                            <Flex align="center" gap="6px" mb="4px">
                                                {msg.senderPhotoURL && (
                                                    <Image
                                                        src={msg.senderPhotoURL}
                                                        alt={msg.senderName}
                                                        w="20px"
                                                        h="20px"
                                                        borderRadius="full"
                                                        objectFit="cover"
                                                    />
                                                )}
                                                <Text fontSize="xs" fontWeight="600" color="fg.muted">
                                                    {msg.senderName}
                                                </Text>
                                            </Flex>
                                        )}
                                        <Box
                                            bg={isOwn ? "brand.secondary" : "bg.surface"}
                                            color={isOwn ? "white" : "fg.default"}
                                            px="14px"
                                            py="10px"
                                            borderRadius="16px"
                                            borderBottomRightRadius={isOwn ? "4px" : "16px"}
                                            borderBottomLeftRadius={isOwn ? "16px" : "4px"}
                                            boxShadow="sm"
                                        >
                                            <Text fontSize="sm" whiteSpace="pre-wrap">
                                                {msg.content}
                                            </Text>
                                        </Box>
                                        <Text fontSize="10px" color="fg.muted" mt="2px">
                                            {formatTime(msg.createdAt)}
                                        </Text>
                                    </Flex>
                                </Flex>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </Box>
                )}
            </Box>

            {/* Input Area */}
            {joined && (
                <MotionBox
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    bg="bg.surface"
                    px="16px"
                    py="12px"
                    borderTop="1px solid"
                    borderColor="border.default"
                    flexShrink={0}
                    pb="calc(12px + env(safe-area-inset-bottom))"
                >
                    <Flex gap="12px" align="center">
                        <Input
                            ref={inputRef}
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            placeholder="Digite sua mensagem..."
                            bg="bg.panel"
                            borderRadius="full"
                            py="12px"
                            px="16px"
                            border="1.5px solid"
                            borderColor="border.default"
                            _focus={{ borderColor: "brand.secondary" }}
                            flex="1"
                        />
                        <Button
                            bg="brand.secondary"
                            color="white"
                            borderRadius="full"
                            w="44px"
                            h="44px"
                            p="0"
                            onClick={handleSend}
                            disabled={!newMessage.trim() || sending}
                            _hover={{ opacity: 0.9 }}
                        >
                            <Icon as={LuSend} boxSize="20px" />
                        </Button>
                    </Flex>
                </MotionBox>
            )}
        </Box>
    );
}

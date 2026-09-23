"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toJsDate } from "@/lib/utils";
import { Box, Flex, Text, Icon, Button, Input, Image, Circle } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuSend,
    LuUsers,
    LuLoader,
    LuCheck,
    LuCheckCheck,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import {
    getChatMessages,
    sendChatMessage,
    joinChatGroup,
    markMessagesAsRead,
    getUserChatMemberships,
    getChatGroupInfo,
} from "@/features/desapega/services";
import type { DesapegaChatMessage, DesapegaChatGroup, DesapegaChatMembership } from "@/types";
import { toaster } from "@/components/ui/toaster";

const MotionBox = motion.create(Box);

function MessageStatus({ isRead, isOwn }: { isRead: boolean; isOwn: boolean }) {
    if (!isOwn) return null;
    
    return (
        <Icon
            as={isRead ? LuCheckCheck : LuCheck}
            boxSize="14px"
            color={isRead ? "#53bdeb" : "whiteAlpha.700"}
            ml="4px"
        />
    );
}

function groupMessagesByDate(messages: DesapegaChatMessage[]): Map<string, DesapegaChatMessage[]> {
    const groups = new Map<string, DesapegaChatMessage[]>();
    
    messages.forEach((msg) => {
        const date = toJsDate(msg.createdAt) ?? new Date();
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        let dateKey: string;
        if (date.toDateString() === today.toDateString()) {
            dateKey = "Hoje";
        } else if (date.toDateString() === yesterday.toDateString()) {
            dateKey = "Ontem";
        } else {
            dateKey = date.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
            });
        }
        
        if (!groups.has(dateKey)) {
            groups.set(dateKey, []);
        }
        groups.get(dateKey)!.push(msg);
    });
    
    return groups;
}

export default function DesapegaChatPage() {
    const params = useParams();
    const router = useRouter();
    const { profile } = useAuthStore();
    
    // Group chat temporarily disabled - redirect to main page
    useEffect(() => {
        router.replace("/desapega");
    }, [router]);
    
    return null; // Temporarily disabled
    const [messages, setMessages] = useState<DesapegaChatMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [joined, setJoined] = useState(false);
    const [checkingMembership, setCheckingMembership] = useState(true);
    const [groupInfo, setGroupInfo] = useState<DesapegaChatGroup | null>(null);
    const [memberCount, setMemberCount] = useState(0);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const chatGroupId = params.id as string;

    useEffect(() => {
        checkMembership();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chatGroupId, profile?.uid]);

    const checkMembership = async () => {
        if (!profile) {
            setCheckingMembership(false);
            return;
        }
        
        try {
            const [memberships, group] = await Promise.all([
                getUserChatMemberships(profile.uid),
                getChatGroupInfo(chatGroupId),
            ]);
            const isMember = memberships.some((m: DesapegaChatMembership) => m.chatGroupId === chatGroupId);
            setJoined(isMember);
            setGroupInfo(group);
            setMemberCount(group?.memberCount || 0);
            
            if (isMember) {
                loadMessages();
            }
        } catch {
            console.error("Error checking membership");
        } finally {
            setCheckingMembership(false);
        }
    };

    useEffect(() => {
        if (!joined) return;

        getChatMessages(chatGroupId).then((msgs) => {
            setMessages(msgs);
            if (profile) {
                markMessagesAsRead(chatGroupId, profile.uid);
            }
        });
    }, [chatGroupId, joined, profile]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const loadMessages = async () => {
        try {
            const msgs = await getChatMessages(chatGroupId);
            setMessages(msgs);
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
            setMemberCount(prev => prev + 1);
            loadMessages();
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

    const formatTime = (date: Date | null) => {
        if (!date) return "";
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
        <Box h="100dvh" bg="#0b141a" display="flex" flexDirection="column" overflow="hidden">
            {/* Header - WhatsApp style */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="#202c33"
                px="12px"
                pt="48px"
                pb="10px"
                flexShrink={0}
            >
                <Flex align="center" gap="8px">
                    <Link href="/desapega">
                        <Icon as={LuArrowLeft} boxSize="22px" color="#aebac1" />
                    </Link>
                    
                    {/* Group Avatar */}
                    <Circle size="40px" bg="brand.secondary" overflow="hidden">
                        <Icon as={LuUsers} boxSize="22px" color="white" />
                    </Circle>
                    
                    {/* Group Info */}
                    <Box flex="1" ml="8px">
                        <Text fontWeight="600" color="#e9edef" fontSize="16px" lineClamp={1}>
                            {groupInfo?.name || "Bazar do Desapego"}
                        </Text>
                        <Text fontSize="12px" color="#8696a0">
                            {memberCount} {memberCount === 1 ? "participante" : "participantes"}
                        </Text>
                    </Box>
                </Flex>
            </MotionBox>

            {/* Messages Area - WhatsApp style background */}
            <Box 
                flex="1" 
                overflow="hidden" 
                display="flex" 
                flexDirection="column"
                bg="#0b141a"
            >
                {checkingMembership ? (
                    <Flex justify="center" align="center" h="100%">
                        <Icon as={LuLoader} boxSize="32px" color="#8696a0" className="animate-spin" />
                    </Flex>
                ) : loading ? (
                    <Flex justify="center" align="center" h="100%">
                        <Icon as={LuLoader} boxSize="32px" color="#8696a0" className="animate-spin" />
                    </Flex>
                ) : !joined ? (
                    <Flex direction="column" justify="center" align="center" h="100%" p="24px">
                        <Circle size="120px" bg="#202c33" mb="20px">
                            <Icon as={LuUsers} boxSize="56px" color="#8696a0" />
                        </Circle>
                        <Text fontWeight="600" color="#e9edef" fontSize="18px" mb="8px">
                            Entre no grupo para participar
                        </Text>
                        <Text fontSize="14px" color="#8696a0" mb="24px" textAlign="center" maxW="280px">
                            Ao entrar, você poderá ver e enviar mensagens no grupo
                        </Text>
                        <Button
                            bg="#00a884"
                            color="white"
                            px="32px"
                            py="14px"
                            borderRadius="20px"
                            fontWeight="600"
                            fontSize="14px"
                            onClick={handleJoin}
                            _hover={{ bg: "#008f72" }}
                        >
                            Entrar no Grupo
                        </Button>
                    </Flex>
                ) : messages.length === 0 ? (
                    <Flex justify="center" align="center" h="100%">
                        <Text color="#8696a0" fontSize="14px">
                            Nenhuma mensagem ainda
                        </Text>
                    </Flex>
                ) : (
                    <Box flex="1" overflowY="auto" px="12px" py="16px">
                        {Array.from(groupMessagesByDate(messages)).map(([dateKey, msgs]) => (
                            <Box key={dateKey}>
                                {/* Date Divider */}
                                <Flex justify="center" mb="12px">
                                    <Box
                                        bg="#1d282f"
                                        px="12px"
                                        py="4px"
                                        borderRadius="8px"
                                    >
                                        <Text fontSize="11px" color="#8696a0" fontWeight="500">
                                            {dateKey}
                                        </Text>
                                    </Box>
                                </Flex>
                                
                                {/* Messages */}
                                {msgs.map((msg, idx) => {
                                    const isOwn = msg.senderId === profile?.uid;
                                    const prevMsg = idx > 0 ? msgs[idx - 1] : null;
                                    const showAvatar = !isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId);
                                    const isRead = msg.readBy && msg.readBy.length > 1;
                                    
                                    return (
                                        <Flex
                                            key={msg.id}
                                            justify={isOwn ? "flex-end" : "flex-start"}
                                            mb="2px"
                                            mt={showAvatar ? "8px" : "2px"}
                                        >
                                            {/* Avatar placeholder for alignment */}
                                            {!isOwn && (
                                                <Box w="32px" mr="4px">
                                                    {showAvatar && msg.senderPhotoURL && (
                                                        <Image
                                                            src={msg.senderPhotoURL}
                                                            alt={msg.senderName}
                                                            w="28px"
                                                            h="28px"
                                                            borderRadius="full"
                                                            objectFit="cover"
                                                        />
                                                    )}
                                                </Box>
                                            )}
                                            
                                            {/* Message Bubble */}
                                            <Box
                                                maxW="75%"
                                                bg={isOwn ? "#005c4b" : "#202c33"}
                                                px="10px"
                                                py="6px"
                                                borderRadius="8px"
                                                borderTopLeftRadius={!isOwn ? "0" : "8px"}
                                                borderTopRightRadius={isOwn ? "0" : "8px"}
                                                boxShadow="sm"
                                            >
                                                {/* Sender Name (for group chats) */}
                                                {!isOwn && showAvatar && (
                                                    <Text 
                                                        fontSize="12px" 
                                                        fontWeight="600" 
                                                        color="#00a884"
                                                        mb="2px"
                                                    >
                                                        {msg.senderName}
                                                    </Text>
                                                )}
                                                
                                                {/* Message Content */}
                                                <Text 
                                                    fontSize="14px" 
                                                    color="#e9edef" 
                                                    whiteSpace="pre-wrap"
                                                    lineHeight="1.4"
                                                >
                                                    {msg.content}
                                                </Text>
                                                
                                                {/* Time and Status */}
                                                <Flex 
                                                    align="center" 
                                                    justify="flex-end" 
                                                    mt="2px"
                                                    gap="4px"
                                                >
                                                    <Text fontSize="11px" color="#8696a0">
                                                        {formatTime(toJsDate(msg.createdAt))}
                                                    </Text>
                                                    <MessageStatus isRead={isRead || false} isOwn={isOwn} />
                                                </Flex>
                                            </Box>
                                        </Flex>
                                    );
                                })}
                            </Box>
                        ))}
                        <div ref={messagesEndRef} />
                    </Box>
                )}
            </Box>

            {/* Input Area - WhatsApp style */}
            {joined && (
                <MotionBox
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    bg="#202c33"
                    px="12px"
                    py="10px"
                    flexShrink={0}
                    pb="calc(10px + env(safe-area-inset-bottom))"
                >
                    <Flex gap="8px" align="center">
                        <Box
                            flex="1"
                            bg="#2a3942"
                            borderRadius="24px"
                            px="16px"
                            py="10px"
                        >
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
                                placeholder="Mensagem"
                                bg="transparent"
                                border="none"
                                p="0"
                                h="auto"
                                fontSize="15px"
                                color="#e9edef"
                                _placeholder={{ color: "#8696a0" }}
                                _focus={{ outline: "none", boxShadow: "none" }}
                            />
                        </Box>
                        <Circle
                            size="42px"
                            bg={newMessage.trim() ? "#00a884" : "#2a3942"}
                            cursor="pointer"
                            onClick={handleSend}
                            transition="all 0.2s"
                            _hover={{ opacity: 0.9 }}
                        >
                            <Icon 
                                as={LuSend} 
                                boxSize="20px" 
                                color={newMessage.trim() ? "white" : "#8696a0"} 
                            />
                        </Circle>
                    </Flex>
                </MotionBox>
            )}
        </Box>
    );
}

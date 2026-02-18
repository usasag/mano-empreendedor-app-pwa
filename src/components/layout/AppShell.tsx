"use client";

import { Box } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { FloatingCart } from "./FloatingCart";

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    // Don't show shell on auth pages
    const isAuthPage =
        pathname.startsWith("/login") ||
        pathname.startsWith("/register") ||
        pathname.startsWith("/recovery") ||
        pathname.startsWith("/complete-profile");

    if (isAuthPage) {
        return <>{children}</>;
    }

    return (
        <>
            <Sidebar />
            <TopBar />
            <FloatingCart />
            <Box
                as="main"
                ml={{ base: 0, md: "240px" }}
                pb={{ base: "80px", md: 0 }}
                minH="100dvh"
                bg="bg.canvas"
            >
                <Box
                    maxW="1100px"
                    mx="auto"
                    px={{ base: 0, md: "32px", lg: "48px" }}
                    py={{ base: 0, md: "8px" }}
                >
                    {children}
                </Box>
            </Box>
            <BottomNav />
        </>
    );
}

"use client";

import { Box } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";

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
            <Box
                as="main"
                ml={{ base: 0, md: "240px" }}
                pb={{ base: "80px", md: 0 }}
                minH="100dvh"
                bg="bg.canvas"
                px={{ base: 0, md: "32px", lg: "48px" }}
                maxW={{ base: "100%", xl: "1400px" }}
                mx="auto"
            >
                {children}
            </Box>
            <BottomNav />
        </>
    );
}

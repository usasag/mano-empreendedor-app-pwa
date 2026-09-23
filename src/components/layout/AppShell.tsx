"use client";

import { Box } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/features/auth/store";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { FloatingCart } from "./FloatingCart";

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const user = useAuthStore((s) => s.user);
    const initialized = useAuthStore((s) => s.initialized);

    const isAuthPage =
        pathname.startsWith("/login") ||
        pathname.startsWith("/register") ||
        pathname.startsWith("/recovery") ||
        pathname.startsWith("/complete-profile");

    const isLandingPage = pathname === "/" && !user;

    // Legal/info pages are reachable straight from the login screen. Without
    // this, a signed-out visitor opening "Termos de Uso" got the full app
    // chrome — a sidebar of links they cannot use, implying they are signed in.
    // Signed-in users keep the chrome so they can navigate back into the app.
    // `user` is null until auth initializes, so the standalone view is what
    // renders first and the sidebar never flashes for a signed-out visitor.
    const isPublicInfoPage =
        pathname.startsWith("/termos") ||
        pathname.startsWith("/privacidade") ||
        pathname.startsWith("/faq");

    if (isAuthPage || isLandingPage || (isPublicInfoPage && !user)) {
        return <>{children}</>;
    }

    return (
        <>
            {/* WCAG 2.4.1: Skip to main content link */}
            <a
                href="#main-content"
                style={{
                    position: "fixed",
                    top: "-100px",
                    left: "16px",
                    zIndex: 9999,
                    background: "#3B82F6",
                    color: "white",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "14px",
                    textDecoration: "none",
                    transition: "top 0.2s",
                }}
                onFocus={(e) => { e.currentTarget.style.top = "16px"; }}
                onBlur={(e) => { e.currentTarget.style.top = "-100px"; }}
            >
                Pular para o conteúdo
            </a>
            <Sidebar />
            <TopBar />
            <FloatingCart />
            <Box
                as="main"
                id="main-content"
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

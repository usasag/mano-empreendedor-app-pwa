"use client";

/**
 * Last-resort error boundary: catches failures in the root layout itself,
 * including the providers (Chakra, i18n, auth). It therefore replaces the whole
 * document and cannot use any of them — the styles below are inline on purpose,
 * because reaching for the design system here is exactly what would fail.
 */
export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="pt-BR">
            <body
                style={{
                    margin: 0,
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "24px",
                    background: "#F8F9FA",
                    color: "#1A202C",
                    fontFamily:
                        "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                }}
            >
                <div style={{ maxWidth: "420px", width: "100%", textAlign: "center" }}>
                    <div style={{ fontSize: "44px", lineHeight: 1, marginBottom: "16px" }}>⚠️</div>
                    <h1 style={{ fontSize: "20px", margin: "0 0 8px", fontWeight: 700 }}>
                        O aplicativo não conseguiu abrir
                    </h1>
                    <p style={{ fontSize: "14px", lineHeight: 1.6, color: "#4A5568", margin: "0 0 24px" }}>
                        Ocorreu um erro inesperado ao carregar a Rede Pró-Família.
                        Tente novamente; se continuar, feche e abra o aplicativo.
                    </p>
                    <button
                        onClick={reset}
                        style={{
                            width: "100%",
                            padding: "12px 16px",
                            fontSize: "15px",
                            fontWeight: 600,
                            color: "#FFFFFF",
                            background: "#3B82F6",
                            border: "none",
                            borderRadius: "8px",
                            cursor: "pointer",
                        }}
                    >
                        Tentar novamente
                    </button>
                    {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
                        this boundary replaces the document after the root layout
                        failed; next/link would need the router that just died. */}
                    <a
                        href="/"
                        style={{
                            display: "block",
                            marginTop: "12px",
                            fontSize: "14px",
                            color: "#2563EB",
                            textDecoration: "none",
                        }}
                    >
                        Ir para o início
                    </a>
                    {error.digest && (
                        <p style={{ fontSize: "12px", color: "#718096", marginTop: "20px" }}>
                            Código do erro: {error.digest}
                        </p>
                    )}
                </div>
            </body>
        </html>
    );
}

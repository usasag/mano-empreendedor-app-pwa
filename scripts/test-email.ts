/**
 * Test script for email notifications via Resend.
 *
 * Usage:
 *   RESEND_API_KEY=re_xxx npm run test:mail
 *
 * Or add RESEND_API_KEY to .env.local and run:
 *   npm run test:mail
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "path";
import { Resend } from "resend";

loadEnv({ path: resolve(process.cwd(), ".env.local") });

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const TO_EMAIL = "vitorbrauna22@gmail.com";

if (!RESEND_API_KEY) {
    console.error("❌ RESEND_API_KEY not found. Set it as env var or in .env.local");
    process.exit(1);
}

const resend = new Resend(RESEND_API_KEY);

async function main() {
    console.log(`📧 Sending test email to ${TO_EMAIL}...`);

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
        <tr><td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
                <tr>
                    <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 60%,#14B8A6 100%);padding:32px 40px;text-align:center;">
                        <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:800;">Mercado Pró-Família</h1>
                    </td>
                </tr>
                <tr>
                    <td style="padding:40px;">
                        <h2 style="color:#1a202c;margin:0 0 16px;font-size:20px;font-weight:700;">Teste de Notificação</h2>
                        <p style="color:#4a5568;margin:0 0 24px;font-size:16px;line-height:1.6;">
                            Este é um e-mail de teste do sistema de notificações do Mercado Pró-Família.
                            Se você recebeu esta mensagem, a integração com Resend está funcionando corretamente!
                        </p>
                        <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                            <tr>
                                <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 100%);border-radius:12px;">
                                    <a href="https://mercado-profamilia-app.web.app" style="display:inline-block;padding:14px 32px;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
                                        Abrir Mercado Pró-Família
                                    </a>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
                <tr>
                    <td style="padding:24px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                        <p style="color:#a0aec0;font-size:12px;margin:0;">
                            © ${new Date().getFullYear()} Mercado Pró-Família. Todos os direitos reservados.
                        </p>
                    </td>
                </tr>
            </table>
        </td></tr>
    </table>
</body>
</html>`;

    try {
        const result = await resend.emails.send({
            from: "Mercado Pró-Família <onboarding@resend.dev>",
            to: TO_EMAIL,
            subject: "Mercado Pró-Família - Teste de Notificação por E-mail",
            html,
        });

        if (result.error) {
            console.error("❌ Resend error:", result.error);
            process.exit(1);
        }

        console.log("✅ Email sent successfully!");
        console.log("   Message ID:", result.data?.id);
    } catch (error) {
        console.error("❌ Failed to send email:", error);
        process.exit(1);
    }
}

main();

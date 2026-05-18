import { Resend } from "resend";

const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const APP_URL = process.env.APP_URL || "https://mercado-profamilia-app.web.app";
const FROM_EMAIL = "Mercado Pró-Familia <onboarding@resend.dev>";

let resend: Resend | null = null;

function getResend(): Resend {
    if (!resend) {
        resend = new Resend(RESEND_API_KEY);
    }
    return resend;
}

interface SendEmailParams {
    to: string;
    subject: string;
    title: string;
    message: string;
    link?: string;
    buttonText?: string;
    locale?: "pt-BR" | "en-US";
}

export async function sendNotificationEmail(params: SendEmailParams): Promise<boolean> {
    if (!RESEND_API_KEY) {
        console.warn("RESEND_API_KEY not configured, skipping email");
        return false;
    }

    try {
        const locale = params.locale === "en-US" ? "en-US" : "pt-BR";
        const htmlLang = locale === "en-US" ? "en-US" : "pt-BR";
        const defaultButtonText = locale === "en-US" ? "View details" : "Ver detalhes";
        const rightsReserved = locale === "en-US"
            ? "All rights reserved."
            : "Todos os direitos reservados.";
        const managePrefsText = locale === "en-US"
            ? "Manage notification preferences"
            : "Gerenciar preferencias de notificacao";

        const unsubscribeUrl = `${APP_URL}/profile/notifications`;
        const actionUrl = params.link || APP_URL;

        const html = `
<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
                    <!-- Header -->
                    <tr>
                        <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 60%,#14B8A6 100%);padding:32px 40px;text-align:center;">
                            <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:800;">Mercado Pró-Familia</h1>
                        </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                        <td style="padding:40px;">
                            <h2 style="color:#1a202c;margin:0 0 16px;font-size:20px;font-weight:700;">${params.title}</h2>
                            <p style="color:#4a5568;margin:0 0 24px;font-size:16px;line-height:1.6;">${params.message}</p>
                            ${params.link ? `
                            <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                                <tr>
                                    <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 100%);border-radius:12px;">
                                        <a href="${actionUrl}" style="display:inline-block;padding:14px 32px;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">
                                            ${params.buttonText || defaultButtonText}
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            ` : ""}
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="padding:24px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                            <p style="color:#a0aec0;font-size:12px;margin:0 0 8px;">
                                © ${new Date().getFullYear()} Mercado Pro-Familia. ${rightsReserved}
                            </p>
                            <a href="${unsubscribeUrl}" style="color:#a0aec0;font-size:12px;text-decoration:underline;">
                                ${managePrefsText}
                            </a>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

        await getResend().emails.send({
            from: FROM_EMAIL,
            to: params.to,
            subject: params.subject,
            html,
        });

        return true;
    } catch (error) {
        console.error("Failed to send email:", error);
        return false;
    }
}

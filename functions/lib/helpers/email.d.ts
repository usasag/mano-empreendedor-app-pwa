interface SendEmailParams {
    to: string;
    subject: string;
    title: string;
    message: string;
    link?: string;
    buttonText?: string;
    locale?: "pt-BR" | "en-US";
}
export declare function sendNotificationEmail(params: SendEmailParams): Promise<boolean>;
export {};

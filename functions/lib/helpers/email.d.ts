interface SendEmailParams {
    to: string;
    subject: string;
    title: string;
    message: string;
    link?: string;
    buttonText?: string;
}
export declare function sendNotificationEmail(params: SendEmailParams): Promise<boolean>;
export {};

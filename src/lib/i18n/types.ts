export type AppLocale = "pt-BR" | "en-US";

export type MessageCatalog = {
    [key: string]: string | MessageCatalog;
};

export type LocaleNamespaceMessages = Record<AppLocale, Record<string, string>>;

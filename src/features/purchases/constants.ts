import type { PaymentMethod } from "@/types/purchase";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
    pix: "PIX",
    dinheiro: "Dinheiro",
    debito: "Débito",
    credito: "Crédito",
    transferencia: "Transferência",
    outro: "Outro",
    nao_informado: "Não informado",
};

export const PAYMENT_METHOD_OPTIONS = [
    { value: "pix", label: "PIX" },
    { value: "dinheiro", label: "Dinheiro" },
    { value: "debito", label: "Débito" },
    { value: "credito", label: "Crédito" },
    { value: "transferencia", label: "Transferência" },
    { value: "outro", label: "Outro" },
    { value: "nao_informado", label: "Não informado" },
];

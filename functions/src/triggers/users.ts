import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";

const ROLE_LABELS: Record<string, string> = {
    membro: "Membro",
    vendedor: "Vendedor",
    instrutor: "Instrutor",
    moderador: "Moderador",
    administrador: "Administrador",
};

export const onUserUpdated = onDocumentUpdated(
    { document: "users/{userId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const before = event.data?.before.data();
        const after = event.data?.after.data();

        if (!before || !after) return;

        const roleBefore = before.role;
        const roleAfter = after.role;

        if (roleBefore === roleAfter) return;

        const userId = event.params.userId;
        const labelBefore = ROLE_LABELS[roleBefore] || roleBefore;
        const labelAfter = ROLE_LABELS[roleAfter] || roleAfter;

        await dispatchNotification({
            userId,
            type: "role_changed",
            title: "Sua função foi alterada",
            message: `Sua função no aplicativo foi alterada de "${labelBefore}" para "${labelAfter}".`,
            link: `/profile`,
            metadata: { previousRole: roleBefore, newRole: roleAfter },
            dedupeKey: `role:${roleBefore}->${roleAfter}`,
        });
    }
);

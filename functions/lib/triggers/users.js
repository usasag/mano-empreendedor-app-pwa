"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onUserUpdated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const ROLE_LABELS = {
    membro: "Membro",
    vendedor: "Vendedor",
    instrutor: "Instrutor",
    moderador: "Moderador",
    administrador: "Administrador",
};
exports.onUserUpdated = (0, firestore_1.onDocumentUpdated)({ document: "users/{userId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after)
        return;
    const roleBefore = before.role;
    const roleAfter = after.role;
    if (roleBefore === roleAfter)
        return;
    const userId = event.params.userId;
    const labelBefore = ROLE_LABELS[roleBefore] || roleBefore;
    const labelAfter = ROLE_LABELS[roleAfter] || roleAfter;
    await (0, helpers_1.dispatchNotification)({
        userId,
        type: "role_changed",
        title: "Sua função foi alterada",
        message: `Sua função no aplicativo foi alterada de "${labelBefore}" para "${labelAfter}".`,
        link: `/profile`,
        metadata: { previousRole: roleBefore, newRole: roleAfter },
        dedupeKey: `role:${roleBefore}->${roleAfter}`,
    });
});

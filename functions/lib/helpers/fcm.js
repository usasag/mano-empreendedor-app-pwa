"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPushNotification = sendPushNotification;
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
const messaging = admin.messaging();
function uniqueStrings(values) {
    return Array.from(new Set(values.filter((v) => typeof v === "string" && v.length > 0)));
}
async function sendPushNotification(userId, payload) {
    const result = { success: 0, failure: 0, invalidTokens: [] };
    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists)
        return result;
    const locale = userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const messageText = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
    const rawTokens = userDoc.data()?.fcmTokens || [];
    const tokens = uniqueStrings(rawTokens);
    if (tokens.length === 0)
        return result;
    if (tokens.length !== rawTokens.length) {
        await db.collection("users").doc(userId).update({
            fcmTokens: tokens,
        });
    }
    const message = {
        tokens,
        notification: {
            title,
            body: messageText,
        },
        data: {
            type: payload.type,
            link: payload.link || "/",
            ...payload.metadata,
        },
        webpush: {
            fcmOptions: {
                link: payload.link || "/",
            },
            notification: {
                icon: "/icons/icon-192x192.png",
                badge: "/icons/icon-72x72.png",
                tag: payload.type,
                renotify: true,
            },
        },
    };
    try {
        const response = await messaging.sendEachForMulticast(message);
        result.success = response.successCount;
        result.failure = response.failureCount;
        // Collect invalid tokens for cleanup
        response.responses.forEach((resp, idx) => {
            if (!resp.success && resp.error) {
                const errorCode = resp.error.code;
                if (errorCode === "messaging/registration-token-not-registered" ||
                    errorCode === "messaging/invalid-registration-token") {
                    result.invalidTokens.push(tokens[idx]);
                }
            }
        });
        // Clean up invalid tokens
        if (result.invalidTokens.length > 0) {
            const validTokens = tokens.filter((t) => !result.invalidTokens.includes(t));
            await db.collection("users").doc(userId).update({
                fcmTokens: validTokens,
            });
        }
    }
    catch (error) {
        console.error(`Failed to send push to user ${userId}:`, error);
    }
    return result;
}

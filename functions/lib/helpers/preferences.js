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
exports.getUserPreferences = getUserPreferences;
exports.getPreferencesFromUserDoc = getPreferencesFromUserDoc;
exports.shouldSendPush = shouldSendPush;
exports.shouldSendPushFromPreferences = shouldSendPushFromPreferences;
exports.shouldSendEmail = shouldSendEmail;
exports.shouldSendEmailFromPreferences = shouldSendEmailFromPreferences;
exports.getUserEmail = getUserEmail;
exports.getUserEmailFromUserDoc = getUserEmailFromUserDoc;
exports.getUserLocale = getUserLocale;
exports.getUserLocaleFromUserDoc = getUserLocaleFromUserDoc;
exports.getUserDisplayName = getUserDisplayName;
exports.getAdminUserIds = getAdminUserIds;
const admin = __importStar(require("firebase-admin"));
const types_1 = require("./types");
const db = admin.firestore();
async function getUserDoc(userId) {
    return db.collection("users").doc(userId).get();
}
async function getUserPreferences(userId) {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists) {
        return (0, types_1.createDefaultPreferences)();
    }
    const data = userDoc.data();
    return data?.notificationPreferences || (0, types_1.createDefaultPreferences)();
}
function getPreferencesFromUserDoc(userDoc) {
    if (!userDoc.exists) {
        return (0, types_1.createDefaultPreferences)();
    }
    const data = userDoc.data();
    return data?.notificationPreferences || (0, types_1.createDefaultPreferences)();
}
async function shouldSendPush(userId, type) {
    const prefs = await getUserPreferences(userId);
    return prefs.push[type] !== false;
}
function shouldSendPushFromPreferences(prefs, type) {
    return prefs.push[type] !== false;
}
async function shouldSendEmail(userId, type) {
    const prefs = await getUserPreferences(userId);
    return prefs.email[type] !== false;
}
function shouldSendEmailFromPreferences(prefs, type) {
    return prefs.email[type] !== false;
}
async function getUserEmail(userId) {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists)
        return null;
    return userDoc.data()?.email || null;
}
function getUserEmailFromUserDoc(userDoc) {
    if (!userDoc.exists)
        return null;
    return userDoc.data()?.email || null;
}
async function getUserLocale(userId) {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists)
        return "pt-BR";
    return userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
}
function getUserLocaleFromUserDoc(userDoc) {
    if (!userDoc.exists)
        return "pt-BR";
    return userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
}
async function getUserDisplayName(userId) {
    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists)
        return "Usuário";
    return userDoc.data()?.displayName || "Usuário";
}
async function getAdminUserIds() {
    const snapshot = await db.collection("users").where("role", "==", "administrador").get();
    return snapshot.docs.map((doc) => doc.id);
}

import * as admin from "firebase-admin";
import { NotificationPreferences, createDefaultPreferences, NotificationType } from "./types";

const db = admin.firestore();

type UserDoc = admin.firestore.DocumentSnapshot<admin.firestore.DocumentData>;

async function getUserDoc(userId: string): Promise<UserDoc> {
    return db.collection("users").doc(userId).get();
}

export async function getUserPreferences(userId: string): Promise<NotificationPreferences> {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists) {
        return createDefaultPreferences();
    }
    const data = userDoc.data();
    return (data?.notificationPreferences as NotificationPreferences) || createDefaultPreferences();
}

export function getPreferencesFromUserDoc(userDoc: UserDoc): NotificationPreferences {
    if (!userDoc.exists) {
        return createDefaultPreferences();
    }
    const data = userDoc.data();
    return (data?.notificationPreferences as NotificationPreferences) || createDefaultPreferences();
}

export async function shouldSendPush(userId: string, type: NotificationType): Promise<boolean> {
    const prefs = await getUserPreferences(userId);
    return prefs.push[type] !== false;
}

export function shouldSendPushFromPreferences(
    prefs: NotificationPreferences,
    type: NotificationType
): boolean {
    return prefs.push[type] !== false;
}

export async function shouldSendEmail(userId: string, type: NotificationType): Promise<boolean> {
    const prefs = await getUserPreferences(userId);
    return prefs.email[type] !== false;
}

export function shouldSendEmailFromPreferences(
    prefs: NotificationPreferences,
    type: NotificationType
): boolean {
    return prefs.email[type] !== false;
}

export async function getUserEmail(userId: string): Promise<string | null> {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists) return null;
    return userDoc.data()?.email || null;
}

export function getUserEmailFromUserDoc(userDoc: UserDoc): string | null {
    if (!userDoc.exists) return null;
    return userDoc.data()?.email || null;
}

export async function getUserLocale(userId: string): Promise<"pt-BR" | "en-US"> {
    const userDoc = await getUserDoc(userId);
    if (!userDoc.exists) return "pt-BR";
    return userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
}

export function getUserLocaleFromUserDoc(userDoc: UserDoc): "pt-BR" | "en-US" {
    if (!userDoc.exists) return "pt-BR";
    return userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
}

export async function getUserDisplayName(userId: string): Promise<string> {
    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists) return "Usuário";
    return userDoc.data()?.displayName || "Usuário";
}

export async function getAdminUserIds(): Promise<string[]> {
    const snapshot = await db.collection("users").where("role", "==", "administrador").get();
    return snapshot.docs.map((doc) => doc.id);
}

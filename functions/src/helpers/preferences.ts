import * as admin from "firebase-admin";
import { NotificationPreferences, createDefaultPreferences, NotificationType } from "./types";

const db = admin.firestore();

export async function getUserPreferences(userId: string): Promise<NotificationPreferences> {
    const userDoc = await db.collection("users").doc(userId).get();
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

export async function shouldSendEmail(userId: string, type: NotificationType): Promise<boolean> {
    const prefs = await getUserPreferences(userId);
    return prefs.email[type] !== false;
}

export async function getUserEmail(userId: string): Promise<string | null> {
    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists) return null;
    return userDoc.data()?.email || null;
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

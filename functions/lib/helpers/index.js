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
exports.getAdminUserIds = exports.getUserDisplayName = exports.getUserLocale = exports.getUserEmail = exports.shouldSendEmail = exports.shouldSendPush = exports.getUserPreferences = exports.sendNotificationEmail = exports.sendPushNotification = exports.createNotificationsForUsers = exports.createNotification = void 0;
exports.dispatchNotification = dispatchNotification;
const notifications_1 = require("./notifications");
const fcm_1 = require("./fcm");
const email_1 = require("./email");
const preferences_1 = require("./preferences");
const admin = __importStar(require("firebase-admin"));
var notifications_2 = require("./notifications");
Object.defineProperty(exports, "createNotification", { enumerable: true, get: function () { return notifications_2.createNotification; } });
Object.defineProperty(exports, "createNotificationsForUsers", { enumerable: true, get: function () { return notifications_2.createNotificationsForUsers; } });
var fcm_2 = require("./fcm");
Object.defineProperty(exports, "sendPushNotification", { enumerable: true, get: function () { return fcm_2.sendPushNotification; } });
var email_2 = require("./email");
Object.defineProperty(exports, "sendNotificationEmail", { enumerable: true, get: function () { return email_2.sendNotificationEmail; } });
var preferences_2 = require("./preferences");
Object.defineProperty(exports, "getUserPreferences", { enumerable: true, get: function () { return preferences_2.getUserPreferences; } });
Object.defineProperty(exports, "shouldSendPush", { enumerable: true, get: function () { return preferences_2.shouldSendPush; } });
Object.defineProperty(exports, "shouldSendEmail", { enumerable: true, get: function () { return preferences_2.shouldSendEmail; } });
Object.defineProperty(exports, "getUserEmail", { enumerable: true, get: function () { return preferences_2.getUserEmail; } });
Object.defineProperty(exports, "getUserLocale", { enumerable: true, get: function () { return preferences_2.getUserLocale; } });
Object.defineProperty(exports, "getUserDisplayName", { enumerable: true, get: function () { return preferences_2.getUserDisplayName; } });
Object.defineProperty(exports, "getAdminUserIds", { enumerable: true, get: function () { return preferences_2.getAdminUserIds; } });
/**
 * Main dispatch function: creates in-app notification, sends push + email
 * based on user preferences. Use this from all trigger functions.
 */
async function dispatchNotification(payload) {
    try {
        await (0, notifications_1.createNotification)(payload);
    }
    catch (error) {
        console.error(`Failed to create notification for user ${payload.userId}:`, error);
    }
    let userDoc = null;
    let prefs = null;
    try {
        userDoc = await admin.firestore().collection("users").doc(payload.userId).get();
        prefs = (0, preferences_1.getPreferencesFromUserDoc)(userDoc);
    }
    catch (error) {
        console.error(`Failed to load preferences for user ${payload.userId}:`, error);
        try {
            prefs = await (0, preferences_1.getUserPreferences)(payload.userId);
        }
        catch (prefsError) {
            console.error(`Fallback preference loading failed for user ${payload.userId}:`, prefsError);
        }
    }
    const pushEnabled = prefs ? (0, preferences_1.shouldSendPushFromPreferences)(prefs, payload.type) : true;
    if (pushEnabled) {
        try {
            await (0, fcm_1.sendPushNotification)(payload.userId, payload);
        }
        catch (error) {
            console.error(`Failed to send push for user ${payload.userId}:`, error);
        }
    }
    const emailEnabled = prefs ? (0, preferences_1.shouldSendEmailFromPreferences)(prefs, payload.type) : true;
    if (emailEnabled) {
        const email = userDoc ? (0, preferences_1.getUserEmailFromUserDoc)(userDoc) : null;
        if (email && userDoc) {
            const locale = (0, preferences_1.getUserLocaleFromUserDoc)(userDoc);
            const subject = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
            const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
            const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
            try {
                await (0, email_1.sendNotificationEmail)({
                    to: email,
                    subject,
                    title,
                    message,
                    link: payload.link,
                    locale,
                });
            }
            catch (error) {
                console.error(`Failed to send email for user ${payload.userId}:`, error);
            }
        }
    }
}

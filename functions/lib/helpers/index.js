"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminUserIds = exports.getUserDisplayName = exports.getUserEmail = exports.shouldSendEmail = exports.shouldSendPush = exports.getUserPreferences = exports.sendNotificationEmail = exports.sendPushNotification = exports.createNotificationsForUsers = exports.createNotification = void 0;
exports.dispatchNotification = dispatchNotification;
const notifications_1 = require("./notifications");
const fcm_1 = require("./fcm");
const email_1 = require("./email");
const preferences_1 = require("./preferences");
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
Object.defineProperty(exports, "getUserDisplayName", { enumerable: true, get: function () { return preferences_2.getUserDisplayName; } });
Object.defineProperty(exports, "getAdminUserIds", { enumerable: true, get: function () { return preferences_2.getAdminUserIds; } });
/**
 * Main dispatch function: creates in-app notification, sends push + email
 * based on user preferences. Use this from all trigger functions.
 */
async function dispatchNotification(payload) {
    // 1. Always create in-app notification
    await (0, notifications_1.createNotification)(payload);
    // 2. Check preferences and send push
    const pushEnabled = await (0, preferences_1.shouldSendPush)(payload.userId, payload.type);
    if (pushEnabled) {
        await (0, fcm_1.sendPushNotification)(payload.userId, payload);
    }
    // 3. Check preferences and send email
    const emailEnabled = await (0, preferences_1.shouldSendEmail)(payload.userId, payload.type);
    if (emailEnabled) {
        const email = await (0, preferences_1.getUserEmail)(payload.userId);
        if (email) {
            await (0, email_1.sendNotificationEmail)({
                to: email,
                subject: payload.title,
                title: payload.title,
                message: payload.message,
                link: payload.link,
            });
        }
    }
}

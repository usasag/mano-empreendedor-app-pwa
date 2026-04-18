// Firebase Cloud Messaging service worker for background push notifications.
// This file MUST be in the public/ directory and served at /firebase-messaging-sw.js

importScripts("https://www.gstatic.com/firebasejs/12.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.9.0/firebase-messaging-compat.js");

firebase.initializeApp({
    apiKey: "AIzaSyDCv6rZpq3r7hS_5XGRY3wlWnF3uryWdC4",
    authDomain: "mercado-profamilia-app.firebaseapp.com",
    projectId: "mercado-profamilia-app",
    storageBucket: "mercado-profamilia-app.firebasestorage.app",
    messagingSenderId: "343803614215",
    appId: "1:343803614215:web:df1f9bd194260c955c46a2",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
    const title = payload.notification?.title || "Mercado Pró-Familia";
    const options = {
        body: payload.notification?.body || "",
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-72x72.png",
        data: payload.data || {},
        tag: payload.data?.type || "default",
        renotify: true,
    };

    self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    var link = event.notification.data?.link || "/";
    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
            for (var i = 0; i < clientList.length; i++) {
                var client = clientList[i];
                if (client.url.includes(self.location.origin) && "focus" in client) {
                    client.navigate(link);
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(link);
            }
        })
    );
});

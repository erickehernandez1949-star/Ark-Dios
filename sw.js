// sw.js — ARK Service Worker con FCM Push Support
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Config Firebase (igual que index.html)
firebase.initializeApp({
  apiKey: "AIzaSyCK6G6h0UzSLO2e57PZHbxUEOS2hAfnwbU",
  authDomain: "eunoia-shop-hn.firebaseapp.com",
  projectId: "eunoia-shop-hn",
  storageBucket: "eunoia-shop-hn.firebasestorage.app",
  messagingSenderId: "91297264195",
  appId: "1:91297264195:web:4f1b742a2b8ccb0f82daf6"
});

const messaging = firebase.messaging();

// ── Notificaciones en background (app cerrada) ──
messaging.onBackgroundMessage(payload => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || 'ARK 📦', {
    body: body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'ark-fcm',
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: '/' }
  });
});

// ── Click en notificación → abrir app ──
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'GO_SEGUIMIENTO' });
          return;
        }
      }
      clients.openWindow('/');
    })
  );
});

// ── Mensajes desde index.html (notifs locales, sin cambios) ──
self.addEventListener('message', e => {
  if (e.data?.type === 'NOTIF') {
    const { nombres, count, turno } = e.data;
    const hora = turno === 'manana' ? '9:00 AM' : turno === 'urgentes' ? '10:00 AM' : '2:30 PM';
    const body = count === 1
      ? `Escríbele a ${nombres[0]}`
      : `${nombres.slice(0, 2).join(', ')}${count > 2 ? ` y ${count - 2} más` : ''}`;
    e.waitUntil(
      self.registration.showNotification(`ARK 📦 — ${count} pendiente${count !== 1 ? 's' : ''}`, {
        body: body + ` (${hora})`,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'seg-' + turno,
        renotify: true,
        vibrate: [200, 100, 200],
        requireInteraction: false
      })
    );
  }
});

self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

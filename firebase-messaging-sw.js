// Firebase Cloud Messaging Service Worker
// This file is required by FCM for handling background notifications

// Import Firebase scripts for service worker
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// Initialize Firebase in service worker
// TODO: Replace with your actual Firebase config
const firebaseConfig = {
  // Add your Firebase configuration here (same as client-side)
  // apiKey: "your-api-key",
  // authDomain: "your-auth-domain",
  // projectId: "your-project-id",
  // storageBucket: "your-storage-bucket",
  // messagingSenderId: "your-sender-id",
  appId: "your-app-id",
  apiKey: "AIzaSyAutsPy9p9PL26XXzI4pJ_Mn7LUKzZxjoQ",
  authDomain: "call-system-operation.firebaseapp.com",
  projectId: "call-system-operation",
  storageBucket: "call-system-operation.firebasestorage.app",
  messagingSenderId: "208871479189",
  appId: "1:208871479189:web:43d278926685a4db7f489c",
  measurementId: "G-4YZBZMKY4R"
};

firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background messages
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // Handle cases where notification might be in data instead of notification
  const title = payload.notification?.title || payload.data?.title || 'New Message';
  const body = payload.notification?.body || payload.data?.body || 'You have a new notification';
  
  const notificationOptions = {
    body: body,
    icon: '/icon-192x192.png', // Add your app icon path
    badge: '/badge-72x72.png', // Add your badge icon path
    data: payload.data || {},
    tag: 'fcm-notification', // Prevent duplicate notifications
    requireInteraction: true, // Keep notification visible until user interacts
    actions: [
      {
        action: 'open',
        title: 'Open',
      },
      {
        action: 'close',
        title: 'Close',
      }
    ]
  };

  self.registration.showNotification(title, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click received.');

  event.notification.close();

  // Handle different actions
  if (event.action === 'close') {
    return;
  }

  // Handle the notification click - you can customize this behavior
  event.waitUntil(
    clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((clientList) => {
      // Check if there's already a window/tab open
      for (const client of clientList) {
        if (client.url.includes('/dashboard') && 'focus' in client) {
          return client.focus();
        }
      }
      // If no window is open, open a new one
      if (clients.openWindow) {
        return clients.openWindow('/dashboard');
      }
    })
  );
});

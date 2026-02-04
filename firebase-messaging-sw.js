
// This script must be in the public/ folder for background messaging to work
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// REPLACE THESE WITH YOUR ACTUAL FIREBASE KEYS
firebase.initializeApp({
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification.title || '¡Alarma de MyDays!';
  const notificationOptions = {
    body: payload.notification.body || 'Es hora de tu alarma sincronizada.',
    icon: 'https://picsum.photos/100/100', // Placeholder icon
    vibrate: [200, 100, 200, 100, 200, 100, 200],
    tag: 'shared-alarm'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

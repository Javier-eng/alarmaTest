
import { getToken, onMessage } from 'firebase/messaging';
import { messaging } from '../firebaseConfig';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

const VAPID_KEY = 'YOUR_PUBLIC_VAPID_KEY_FROM_FIREBASE_CONSOLE';

export const requestNotificationPermission = async (userId: string) => {
  if (!messaging) return null;

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, { vapidKey: VAPID_KEY });
      if (token) {
        console.log('FCM Token received:', token);
        // Store token in Firestore for the user
        await updateDoc(doc(db, 'users', userId), {
          fcmToken: token
        });
        return token;
      }
    } else {
      console.warn('Notification permission denied');
    }
  } catch (error) {
    console.error('Error getting FCM token:', error);
  }
  return null;
};

export const onForegroundMessage = () => {
  if (!messaging) return;
  onMessage(messaging, (payload) => {
    console.log('Foreground message received:', payload);
    // Simple browser alert for demo purposes
    if (payload.notification) {
      new Notification(payload.notification.title || 'Alarma!', {
        body: payload.notification.body,
        icon: 'https://picsum.photos/100/100'
      });
    }
  });
};

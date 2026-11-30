'use client';

import { useEffect, useState } from 'react';
import { getToken } from 'firebase/messaging';
import { getMessagingInstance } from '@/lib/firebase/client';
import { saveFcmToken } from '@/lib/firestore/settings';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';

interface NotificationSetupProps {
  uid: string;
}

export default function NotificationSetup({ uid }: NotificationSetupProps) {
  const [status, setStatus] = useState<'idle' | 'granted' | 'denied' | 'unsupported'>('idle');

  useEffect(() => {
    if (!('Notification' in window)) {
      setStatus('unsupported');
      return;
    }
    if (Notification.permission === 'granted') {
      setStatus('granted');
      registerToken();
    }
  }, []);

  const registerToken = async () => {
    try {
      const messaging = await getMessagingInstance();
      if (!messaging) return;

      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
        serviceWorkerRegistration: await navigator.serviceWorker.register('/firebase-messaging-sw.js'),
      });

      if (token) {
        await saveFcmToken(uid, token);
        setStatus('granted');
      }
    } catch (err) {
      console.error('FCM token error:', err);
    }
  };

  const requestPermission = async () => {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await registerToken();
    } else {
      setStatus('denied');
    }
  };

  if (status === 'granted' || status === 'unsupported') return null;

  return (
    <div className="glass-surface border border-white/20 rounded-2xl p-4 mx-4 mt-4 shadow-xl">
      <div className="flex items-center gap-2">
        <NotificationsActiveRoundedIcon sx={{ fontSize: 18 }} className="text-white" />
        <p className="text-white font-bold text-sm">Reminders Enable Karo</p>
      </div>
      <p className="text-white/70 text-xs mt-1">
        Due date aane par notification milegi — koi reminder miss nahi hoga.
      </p>
      {status === 'denied' ? (
        <p className="text-red-400 text-xs mt-2 font-medium">
          Notifications blocked hain. Browser settings mein allow karo.
        </p>
      ) : (
        <button
          onClick={requestPermission}
          className="mt-3 bg-white text-black font-extrabold rounded-xl px-4 py-2 text-xs hover:bg-white/90 active:scale-95 transition"
        >
          Allow Notifications
        </button>
      )}
    </div>
  );
}

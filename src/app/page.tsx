'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import LandingPage from '@/components/landing/LandingPage';
import PhoneAuth from '@/components/auth/PhoneAuth';
import Dashboard from '@/components/dashboard/Dashboard';

export default function Home() {
  const { user, loading, signInWithGoogle, setPhoneUser } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#07080a] text-white p-4 select-none">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 overflow-hidden shadow-2xl">
          <img
            src="/khatabol-icon-bw-dark.svg"
            alt="Khatabol Logo"
            className="w-full h-full object-cover animate-pulse"
          />
        </div>
        <h2 className="text-xl font-black tracking-tight text-white font-num">Khatabol</h2>
        <p className="text-xs text-white/60 mt-1.5 font-medium tracking-wide">Starting voice khata...</p>
      </div>
    );
  }

  // If user is authenticated, direct straight into the OS Dashboard
  if (user) {
    return <Dashboard />;
  }

  // If user clicked login/signup, show auth screen
  if (showAuth) {
    return (
      <PhoneAuth
        onBackToLanding={() => setShowAuth(false)}
        onLoginSuccess={(u) => setPhoneUser(u)}
      />
    );
  }

  // Default initial public view: Landing Page with Floating Pill Nav and Google Auth
  return (
    <LandingPage
      onStartAuth={() => setShowAuth(true)}
      onGoogleLogin={() => {
        signInWithGoogle().catch((err) => {
          console.warn('Google sign in error:', err);
          setShowAuth(true);
        });
      }}
    />
  );
}

# Chai Tapri OS — Setup Guide

## Quick Start

```bash
cd d:\kathavani\chai-tapri-os
npm install
# Fill in .env.local with your real keys (see below)
npm run dev
```

---

## Environment Variables

Edit `.env.local` with your real credentials:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase Console → Project Settings → Web App |
| `FIREBASE_ADMIN_*` | Firebase Console → Project Settings → Service Accounts → Generate New Private Key |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | Firebase Console → Cloud Messaging → Web Push Certificates |
| `SARVAM_API_KEY` | [sarvam.ai](https://sarvam.ai) → API Keys |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com) → API Keys |
| `CRON_SECRET` | Any random string — used to protect the cron endpoint |

---

## Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Phone Authentication** (Auth → Sign-in Providers)
3. Create **Firestore Database** (start in test mode, then apply security rules)
4. Enable **Cloud Messaging** (for push notifications)
5. Deploy Firestore security rules:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

---

## Firestore Security Rules

The file `firestore.rules` restricts each vendor to their own data:
```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth.uid == uid;
}
```

---

## Deploy to Vercel

```bash
npm install -g vercel
vercel --prod
# Add all .env.local variables in Vercel Dashboard → Settings → Environment Variables
```

The `vercel.json` already configures a daily cron at 2 AM UTC (7:30 AM IST) to check due reminders.

---

## Voice Flow

```
Hold mic → MediaRecorder → /api/voice/stt (Sarvam) → transcript
  → /api/voice/intent (Gemini Flash) → JSON intent
  → App reads back via /api/voice/tts (Sarvam Bulbul)
  → Vendor says "Haan" → Firestore write → Spoken confirmation
```

**Supported voice commands (Hindi/Telugu/Hinglish):**
- `Raju ko 850 ka pipe udhaar diya, kal tak` → Add credit given
- `Gupta hardware se 4000 ka maal udhaar liya` → Add borrowed  
- `Aaj chai patti 400 ki li` → Add expense
- `Raju ne 300 diye` → Record payment
- `Raju ka kitna baaki hai?` → Balance query
- `Raju ko payment link bhejo` → Generate UPI link (Phase 2)
- Multi-action: entire sentence handled as one router command

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Auth gate → Dashboard
│   ├── layout.tsx                  # Root layout + PWA metadata
│   └── api/
│       ├── voice/stt/route.ts      # Sarvam STT endpoint
│       ├── voice/tts/route.ts      # Sarvam TTS endpoint
│       ├── voice/intent/route.ts   # Gemini intent parser
│       ├── upi/link/route.ts       # UPI deep-link builder (Phase 2)
│       ├── reminders/check/route.ts # Cron: send due notifications
│       ├── payments/webhook/route.ts # Payment gateway callback
│       └── notifications/action/route.ts # Notification action handler
├── components/
│   ├── auth/PhoneAuth.tsx          # Phone OTP login
│   ├── dashboard/Dashboard.tsx     # Main dashboard (4 tabs)
│   ├── entries/AddEntryForm.tsx    # Add entry form
│   ├── parties/PartiesList.tsx     # Parties/people list
│   ├── voice/VoiceMicButton.tsx    # Floating mic button + confirm
│   ├── payments/UpiPaymentLink.tsx # UPI link generator UI
│   └── notifications/NotificationSetup.tsx
├── hooks/
│   ├── useAuth.ts                  # Firebase Auth hook
│   └── useVoice.ts                 # Voice recording + STT + intent hook
├── lib/
│   ├── types.ts                    # All TypeScript types
│   ├── firebase/
│   │   ├── client.ts               # Firebase client SDK
│   │   └── admin.ts                # Firebase Admin SDK (lazy, server-only)
│   ├── firestore/
│   │   ├── entries.ts              # Entry CRUD + subscriptions
│   │   ├── parties.ts              # Party CRUD + subscriptions
│   │   └── settings.ts             # User settings
│   ├── utils/dates.ts              # Date parsing, INR formatting
│   └── router/multiActionRouter.ts # Phase 2 multi-action + supplier message
public/
├── manifest.json                   # PWA manifest
└── firebase-messaging-sw.js        # Service worker for FCM
firestore.rules                     # Firestore security rules
vercel.json                         # Vercel cron config
```

---

## Phase Checklist

### ✅ Phase 1 — Implemented
- [x] Record credit given, borrowed, expenses with custom categories
- [x] Quick-add buttons (3 big buttons)
- [x] Voice entry: STT → Sarvam → Gemini intent → TTS readback → confirm
- [x] Voice for all operations (22 intents defined)
- [x] Safety rules: read-back + "haan/nahi" before saving
- [x] Party list with running balances, partial payments, mark settled
- [x] Notifications: due-today, overdue, via FCM web push
- [x] Notification actions: Paid, Snooze — directly from notification
- [x] Dashboard: green (to receive) / red (to pay), due today, overdue alerts
- [x] Large-text, high-contrast UI
- [x] Offline support (Firestore IndexedDB persistence)
- [x] PWA (installable, manifest, service worker)
- [x] Phone OTP login (Firebase Authentication)
- [x] Firestore security rules (uid-scoped)

### ✅ Phase 2 — Implemented  
- [x] UPI payment link builder (NPCI deep-link format)
- [x] Share link via Web Share API or clipboard copy
- [x] Payment gateway webhook to auto-mark entries paid
- [x] Multi-action router (one sentence → multiple actions via Gemini)
- [x] Supplier order message builder

### 🗺️ Phase 3 — Roadmap (not yet built)
- [ ] Credit limit warnings, trust score
- [ ] Photo bill capture (OCR)
- [ ] Payment matching (UPI → entry auto-match)
- [ ] Staff access, multi-shop
- [ ] GST-ready invoices
- [ ] Export PDF/Excel

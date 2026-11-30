<div align="center">

# 🎙️ K H A T A B O L
### *Apna Hisaab, Apni Awaaz*
**The Zero-Friction Voice Operating System for India's 65 Million MSMEs**

[![Next.js 16](https://img.shields.io/badge/Next.js-16.4-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![Sarvam AI](https://img.shields.io/badge/Sarvam_AI-Indic_Speech-orange?style=for-the-badge)](https://sarvam.ai/)
[![Wispr Flow](https://img.shields.io/badge/Wispr_Flow-Streaming_Wave-purple?style=for-the-badge)](https://wisprflow.ai/)
[![Docker Ready](https://img.shields.io/badge/Docker-1--Command_Up-2496ED?style=for-the-badge&logo=docker)](./DOCKER_README.md)
[![Vercel Deployed](https://img.shields.io/badge/Vercel-Production_Edge-000000?style=for-the-badge&logo=vercel)](https://vercel.com/)

<p align="center">
  <a href="#-the-problem">The Problem</a> •
  <a href="#-the-solution-how-it-works">How It Works</a> •
  <a href="#-core-capabilities">Capabilities</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-quick-run-docker--local">Quick Start</a> •
  <a href="#-cloud-deployment">Deployment</a> •
  <a href="#-pitch-deck--whitepaper">Pitch Deck</a>
</p>

---

</div>

## 💡 The Problem

Millions of local merchants, Kirana owners, and chai vendors in India lose **10–15 hours every week** writing paper ledgers or struggling with tedious mobile forms with grease or water on their hands.

| Traditional Manual Khata | Traditional Mobile Apps | 🎙️ Khatabol Voice OS |
| :--- | :--- | :--- |
| ❌ Torn, burnt, or lost paper notebooks | ⚠️ Requires 8+ manual clicks per entry | ⚡ **1 Voice Command (<2 seconds)** |
| ❌ Impossible to calculate totals instantly | ⚠️ English/Hindi text-heavy forms | 🗣️ **Native Telugu, Hindi & English** |
| ❌ Awkward collection conversations | ⚠️ Clunky manual reminders | 📲 **Instant automated WhatsApp + UPI links** |

---

## ⚡ The Solution: How It Works

```
              ┌────────────────────────────────────────┐
              │  Merchant Speaks into Phone or Tablet  │
              │ "రమేష్ అన్న 500 ఇచ్చాడు చాయ్ కి"        │
              └──────────────────┬─────────────────────┘
                                 │
                                 ▼
              ┌────────────────────────────────────────┐
              │     Sarvam AI Indic Speech-to-Text     │
              │  Wispr Flow Live Audio Streaming Wave  │
              └──────────────────┬─────────────────────┘
                                 │
                                 ▼
              ┌────────────────────────────────────────┐
              │     Multi-Action AI Intent Engine      │
              │  Party: Ramesh • Type: CREDIT (Lene)   │
              │  Amount: ₹500  • Note: Chai            │
              └──────────────────┬─────────────────────┘
                                 │
             ┌───────────────────┴───────────────────┐
             ▼                                       ▼
┌─────────────────────────┐             ┌─────────────────────────┐
│ Real-Time Ledger Update │             │ Instant WhatsApp + UPI  │
│ Firestore Sync & PWA SW │             │ Dynamic 1-Click Pay QRs │
└─────────────────────────┘             └─────────────────────────┘
```

---

## ✨ Core Capabilities

### 🗣️ Multi-Lingual Indic Voice Recognition
- Real-time speech understanding tuned for code-mixed everyday dialects:
  - **Telugu**: *"శ్రీను కి 200 ఇచ్చాను పాలు కోసం"*
  - **Hindi**: *"रमेश भाई ने ₹500 चाय का जमा कराया"*
  - **English**: *"Received 1200 from Suresh for morning snacks"*
- Powered by **Sarvam AI (saaras:v2)** and high-performance multi-action intent parsers.

### 🌊 Wispr Flow Acoustic Waveforms
- Real-time audio streaming feedback using the official Wispr Flow voice mark and fluid animations.
- Dynamic color feedback: Live pulsating sound waves during recording, instant haptic and audio confirmation on ledger save.

### 📲 NPCI-Compliant UPI Deep-Links & WhatsApp Reminders
- Generate instant `upi://pay` deep-links and dynamic QR codes with exact merchant VPA and transaction amounts.
- Send WhatsApp collection reminders with ledger balance summaries in one tap.

### 📱 Progressive Web App (PWA) & Offline Resiliency
- Installable on desktop, Android, and iOS.
- Dynamic Web Push Service Worker (`/firebase-messaging-sw.js`) that injects credentials at runtime without exposing static keys in Git.

---

## 🛠️ System Architecture

```
khatabol/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Landing page, Floating Pill Nav & OS Dashboard
│   │   ├── layout.tsx                  # Global theme, font preloads, PwaRegister
│   │   └── api/                        # Serverless backend functions (Vercel / Node)
│   │       ├── voice/intent/           # Multilingual speech intent & entity extractor
│   │       ├── voice/stt/              # Indic Speech-to-Text proxy
│   │       ├── voice/tts/              # Audio synthesis for ledger confirmations
│   │       ├── upi/link/               # Dynamic NPCI UPI QR code generator
│   │       ├── payments/webhook/       # Real-time payment verification webhook
│   │       ├── reminders/check/        # Scheduled automated collection cron
│   │       ├── account/delete/         # GDPR & DPDP compliant account wiper
│   │       └── firebase-messaging-sw/  # Dynamic environment-backed Service Worker
│   ├── components/
│   │   ├── dashboard/                  # Multi-screen ledger, filters & balances
│   │   ├── landing/                    # Glassmorphic showcase & interactive iPhone mockup
│   │   ├── ui/                         # FlowVoiceMark, InteractiveVoiceWave, Orbs
│   │   └── voice/                      # Audio recording triggers & floating mic
│   └── lib/
│       ├── firebase/                   # Dual Client + Admin SDK singletons
│       └── firestore/                  # Optimistic offline-cached database queries
├── Dockerfile                          # Multi-stage Next.js Turbopack runner
├── docker-compose.yml                  # Root 1-command startup orchestration
├── vercel.json                         # Automated daily reminder cron configuration
└── PITCH_DECK.md                       # Comprehensive business & technical deck
```

---

## 🚀 Quick Run: Docker & Local

### Option A: Run with Docker (Recommended)
Start the entire stack in an isolated, production-ready container:
```bash
docker compose up -d
```
Visit **`http://localhost:3000`** in your browser.

To stop the containers:
```bash
docker compose down
```

---

### Option B: Local Node.js Development
1. **Clone the repository**:
   ```bash
   git clone https://github.com/Jagadesh-1811/KHATABOL.git
   cd KHATABOL
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Secrets**:
   Create `.env.local` with your credentials:
   ```env
   # Firebase Client SDK
   NEXT_PUBLIC_FIREBASE_API_KEY=your_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_VAPID_KEY=your_vapid_key

   # AI Engines & Speech Models
   SARVAM_API_KEY=your_sarvam_key
   GEMINI_API_KEY=your_gemini_key
   WISPR_FLOW_API_KEY=your_wispr_key

   # Firebase Admin SDK (Serverless Backend)
   FIREBASE_ADMIN_PROJECT_ID=your_project
   FIREBASE_ADMIN_CLIENT_EMAIL=your_service_account_email
   FIREBASE_ADMIN_PRIVATE_KEY="your_private_key"
   ```

4. **Launch development server**:
   ```bash
   npm run dev
   ```

---

## ☁️ Cloud Deployment (Vercel)

Khatabol is pre-configured for seamless 1-click deployment on **Vercel**:

1. Import **`Jagadesh-1811/KHATABOL`** on [vercel.com/new](https://vercel.com/new).
2. Keep **Build and Output Settings** at default (`next build`).
3. Add your environment keys from `.env.local` under **Environment Variables**.
4. Click **Deploy** — frontend pages deploy to the global CDN, while all `/api` endpoints automatically become distributed Serverless Functions.

---

## 📑 Pitch Deck & Business Whitepaper

Read our comprehensive breakdown covering:
- **Target Market**: TAM ($1.8B) / SAM ($420M) / SOM ($45M) across India's Tier 2–4 retail trade.
- **Unit Economics**: Free Tier (ad/UPI-funded) & Pro Tier (₹99/month for multi-store audio analytics).
- **Risk Mitigation & Fallbacks**: Triple-layer redundancy (Sarvam AI ➔ Gemini 2.5 Flash ➔ Local Whisper offline).

👉 **[Read the Full Pitch Deck (PITCH_DECK.md)](./PITCH_DECK.md)**

---

<div align="center">
  <p>Built with ❤️ for Indian MSMEs by <a href="https://github.com/Jagadesh-1811">Jagadesh-1811</a></p>
  <p>Licensed under the <a href="./LICENSE">MIT License</a></p>
</div>

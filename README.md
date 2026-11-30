# 🎙️ KHATABOL (Voice Khata OS)

> **Apna Hisaab, Apni Awaaz** — Next-Gen Voice-Driven Multi-Lingual Accounting OS designed for India's 65M+ MSMEs, Kirana stores, and Chai Tapris. Built for rapid, zero-friction transaction recording via Sarvam AI, Wispr Flow waveforms, real-time Firebase syncing, and automated WhatsApp reminders.

---

## 🌟 Key Features

- **🗣️ Natural Voice Accounting**: Speak in **Telugu, Hindi, or English** (e.g. *"Ramesh gave 500 rupees for tea"*, *"శ్రీను కి 200 బాకీ"*).
- **⚡ Real-Time Intent & Extraction**: Powered by **Sarvam AI STT & Multi-Action Router** to automatically parse amount, customer/supplier name, debit/credit (`Lena` / `Dena`), and notes.
- **✨ Wispr Flow Integration**: Streaming speech animation, interactive live voice visualizer, and authentic Wispr Flow voice mark lockup.
- **📱 PWA & Offline Support**: Progressive Web App with service worker, dynamic manifest, and desktop/mobile notification triggers.
- **🔐 Secure Firebase Auth & Real-Time Sync**: Real-time Firestore ledger, Google OAuth + Phone authentication with phone-number masking and PIN protection.
- **💬 WhatsApp Reminders & UPI**: One-tap auto-generated payment links and ledger summaries sent directly to customers.
- **🐳 One-Command Docker Setup**: Fully containerized with multi-stage Next.js Turbopack runner.

---

## 🚀 Quick Start with Docker

Start the entire stack with a single command:
```bash
docker compose up -d
```
The application will be live at **`http://localhost:3000`**.

---

## 💻 Local Development

### Prerequisites
- Node.js 20+
- npm or pnpm

### Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/Jagadesh-1811/KHATABOL.git
   cd KHATABOL
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create `.env.local` using the template below:
   ```env
   # Firebase Client
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_VAPID_KEY=your_vapid_key

   # Voice & AI APIs
   SARVAM_API_KEY=your_sarvam_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

---

## 📊 Pitch Deck & Product Spec
For the complete technical breakdown, market sizing (TAM/SAM/SOM), and launch strategy, refer to:
- [PITCH_DECK.md](./PITCH_DECK.md)
- [DOCKER_README.md](./DOCKER_README.md)
- [SETUP.md](./SETUP.md)

---

## 📄 License
MIT License. Created by [Jagadesh-1811](https://github.com/Jagadesh-1811).

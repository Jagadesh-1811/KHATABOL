# Khatabol Backend Services

This folder contains all backend API routes, AI engine integrations, Firebase Admin SDK logic, and background jobs.

## Architecture

| Route / Module | Purpose |
| :--- | :--- |
| `voice/intent` | Sarvam AI & Wispr Flow multilingual speech intent classification & entity extraction |
| `voice/stt` | High-fidelity Indic Speech-to-Text via Sarvam AI API (`saaras:v2`) |
| `voice/tts` | Real-time Indic Text-to-Speech synthesis for ledger confirmations |
| `contacts` | Address book & party synchronization for Khatabol customers/suppliers |
| `upi/link` | Dynamic NPCI-compliant UPI deep-link generation (`upi://pay?...`) with QR codes |
| `payments/webhook` | Real-time payment verification webhook receiver |
| `reminders/check` | Automated daily reminder cron job (configured with Vercel Cron) |
| `account/delete` | GDPR / DPDP compliant permanent account & subcollection wipeout |
| `firebase-messaging-sw` | Dynamic runtime Web Push Service Worker with secret injection |
| `admin.ts` | Firebase Admin SDK singleton with service account credential authentication |

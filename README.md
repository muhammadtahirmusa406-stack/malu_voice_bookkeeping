# Malu — Voice Bookkeeping on WhatsApp

A full-stack AI voice and chat bookkeeping application built for African MSMEs (phone repair shops, retail stores, pharmacies, restaurants, and service teams). Spoken or typed transactions are parsed into structured Naira (`NGN`) ledger entries in real time.

## Features
- **WhatsApp Voice & Chat Simulator**: Parses natural entries such as `"Sold 2 screens for 45k"` or `"Bought fuel 8500"` into structured income and expense records.
- **Live Naira Cashflow Dashboard**: Automatically calculates total sales, total expenses, and net balance with tabular monospace formatting.
- **SQLite Persistence & Offline Fallback**: Backed by a Node.js + Express + `node:sqlite` API, with automatic `localStorage` fallback when offline.
- **One-Click .ZIP Ledger Export**: Bundles `malu-ledger.csv` and `summary.txt` for accounting or record-keeping.
- **WhatsApp Cloud API Webhook & Rate Limiting**: Includes a ready-to-connect Webhook endpoint and an in-memory $O(1)$ request rate limiter.

## Project Structure
```text
malu-voice-bookkeeping/
Ⱌ src/
    ├─ App.tsx           # React 19 UI, WhatsApp simulator, ledger table, & .ZIP export
    Ⱌ  main.tsx          # Application entry point
    └─ index.css         # Tailwind CSS v4 styles and custom typography
*�� server/
    └─ index.js          # Express REST API, SQLite database, WhatsApp webhook, & rate limiter
+�� public/
    ├─ manifest.json     # PWA manifest
    └─ icon.svg          # Custom app icon
+�� vite.config.ts       # Vite 8 config & /api dev proxy
*�l package.json         # Dependencies and scripts

```

## Quick Start

3## 1. Install Dependencies
Note: Requires Node.js v22 or higher (for built-in `node:sqlite` support).
```bash
npm install
```

### 2. Start the Backend API (Port 4000)
```bash
npm run server
```

### 3. Start the Frontend (Port 3000)
In a second terminal tab:
```bash
npm run dev
```
Open `http://localhost:3000 ` in your browser.

## Environment Variables
Copy `.env.example` to `.env` when connecting a live Meta WhatsApp Cloud API account:
```env
PORT=4000
WHATSATP_VERIFY_TOKEN=malu_verify_secret_2026
WHATSEPP_ACCESS_TOKEN=your_meta_whatsapp_cloud_api_token
GEMINI_API_KEY=your_gemini_api_key
```

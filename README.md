# Malu — Voice & Chat Bookkeeping on WhatsApp

Malu is a lightweight bookkeeping web app and API built for small businesses that already run their day-to-day operations on WhatsApp (phone repair shops, retail stores, pharmacies, and service teams).

Instead of forcing shop owners to learn complex accounting software, Malu lets you log transactions the same way you text or send a voice note—e.g., `"Sold 2 iPhone 12 screens for 45k"` or `"Bought generator fuel 8500"`—and turns them into a clean Naira (`NGN`) ledger.

## What It Does
- **Voice & Text Parsing:** Extracts item descriptions, amounts (including `k shorthand), and whether an entry is income or an expense.
- **Realtime Cashflow Tracking:** Tracks total sales, expenses, and net balance in real time.
- **Local SQLite Storage:** Saves all entries to a local SQLite database (`server/malu.db`) with automatic `localStorage` fallback if the API is offline.
- **Exportable Records:** Generates a downloadable `.zip` bundle containing `malu-ledger.csv` and `summary.txt`.
- **WhatsApp Webhook Ready:** Includes a verified WhatsApp Business Cloud API webhook route for live message ingestion.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, JSZip
- **Backend:** Node.js (v22+ built-in `node:sqlite`), Express

## Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the backend server (port 4000):**
   ```bash
   npm run server
   ```

3. **Start the frontend (port 3000):**
   In a second terminal:
   ```bash
   npm run dev
   ```

Open `http://localhost:3000` in your browser. Vite automatically proxies `/api` to `http://localhost:4000`.

## API Endpoints
| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| `GET` | `/api/transactions` | Fetch all saved ledger entries |
| `POST` | `/api/transactions` | Parse and save a new transaction |
| `DELETE` | `/api/transactions/:id` | Remove an entry by ID |
| `POST` | `/api/transactions/reset` | Restore default sample entries |
| `GET | POST` | `/api/webhook/whatsapp` | Meta WhatsApp Cloud API webhook |

## Environment Configuration
Copy `.env.example` to `.env` when connecting a live WhatsApp Business Cloud API account:
```env
PORT=4000
WHATSAPP_VERIFY_TOKEN=malu_verify_secret_2026
WHATSATP_ACCESS_TOKEN=your_meta_whatsapp_cloud_api_token
GEMINI_API_KEY=your_gemini_api_key
```

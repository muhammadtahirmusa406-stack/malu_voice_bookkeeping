import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

// --- 1. SQLite Database Setup ---
const db = new DatabaseSync(path.join(__dirname, 'malu.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    time TEXT NOT NULL,
    rawInput TEXT NOT NULL,
    source TEXT NOT NULL,
    item TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL,
    createdAt INTEGER NOT NULL
  )
`);

const SEED_ENTRIES = [
  {
    id: '1',
    time: '09:14 AM',
    rawInput: 'Voice note (0:06): "Sold two iPhone 12 screens for 45k"',
    source: 'Voice Note',
    item: '2x iPhone 12 Screen Replacement',
    type: 'income',
    amount: 45000,
    createdAt: Date.now() - 3000,
  },
  {
    id: '2',
    time: '11:30 AM',
    rawInput: 'Chat: "Bought generator fuel 8500"',
    source: 'WhatsApp Chat',
    item: 'Generator Fuel',
    type: 'expense',
    amount: 8500,
    createdAt: Date.now() - 2000,
  },
  {
    id: '3',
    time: '02:15 PM',
    rawInput: 'Voice note (0:04): "Customer paid 15,000 for charging port"',
    source: 'Voice Note',
    item: 'Charging Port Repair',
    type: 'income',
    amount: 15000,
    createdAt: Date.now() - 1000,
  },
];

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS total FROM transactions').get().total;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO transactions (id, time, rawInput, source, item, type, amount, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of SEED_ENTRIES) {
      insert.run(row.id, row.time, row.rawInput, row.source, row.item, row.type, row.amount, row.createdAt);
    }
  }
}
seedIfEmpty();

// --- 2. Rate-Limiting Guard (In-Memory O(1) Hash Map) ---
const requestHits = new Map();
function rateLimit(req, res, next) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 60;

  const record = requestHits.get(ip);
  if (!record || now > record.resetAt) {
    requestHits.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }
  record.count += 1;
  if (record.count > maxRequests) {
    return res.status(429).json({ error: 'Too many requests. Please try again in 1 minute.' });
  }
  return next();
}
app.use('/api', rateLimit);

// --- 3. Message Parser Helper ---
function parseMessageToEntry(text, source = 'WhatsApp Chat') {
  const lower = text.toLowerCase();
  const isExpense = /(bought|paid for|fuel|rent|expense|spent|restock|transport)/.test(lower);
  const numMatch = lower.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/);
  let amount = 5000;
  if (numMatch) {
    amount = parseFloat(numMatch[1]) * (numMatch[2] === 'k' ? 1000 : 1);
  }

  return {
    id: Date.now().toString(),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    rawInput: `${source === 'Voice Note' ? 'Voice note' : 'Chat'}: "${text}"`,
    source,
    item: text.length > 42 ? `${text.slice(0, 42)}...` : text,
    type: isExpense ? 'expense' : 'income',
    amount,
    createdAt: Date.now(),
  };
}

// --- 4. REST API Routes ---
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'sqlite', timestamp: new Date().toISOString() });
});

app.get('/api/transactions', (_req, res) => {
  const rows = db.prepare('SELECT * FROM transactions ORDER BY createdAt DESC').all();
  res.json(rows);
});

app.post('/api/transactions', (req, res) => {
  const { text, source } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Message text is required.' });
  }

  const validSource = source === 'Voice Note' ? 'Voice Note' : 'WhatsApp Chat';
  const entry = parseMessageToEntry(text.trim(), validSource);

  db.prepare(`
    INSERT INTO transactions (id, time, rawInput, source, item, type, amount, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(entry.id, entry.time, entry.rawInput, entry.source, entry.item, entry.type, entry.amount, entry.createdAt);

  res.status(201).json(entry);
});

app.delete('/api/transactions/:id', (req, res) => {
  db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
  res.json({ deleted: true, id: req.params.id });
});

app.post('/api/transactions/reset', (_req, res) => {
  db.exec('DELETE FROM transactions');
  seedIfEmpty();
  const rows = db.prepare('SELECT * FROM transactions ORDER BY createdAt DESC').all();
  res.json(rows);
});

// --- 5. WhatsApp Business Cloud API Webhook ---
app.get('/api/webhook/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === (process.env.WHATSAPP_VERIFY_TOKEN || 'malu_verify_secret_2026')) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post('/api/webhook/whatsapp', (req, res) => {
  const message = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (message?.type === 'text' && message?.text?.body) {
    const entry = parseMessageToEntry(message.text.body, 'WhatsApp Chat');
    db.prepare(`
      INSERT INTO transactions (id, time, rawInput, source, item, type, amount, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(entry.id, entry.time, entry.rawInput, entry.source, entry.item, entry.type, entry.amount, entry.createdAt);
  }
  res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log(`Malu backend running on http://localhost:${PORT}`);
});

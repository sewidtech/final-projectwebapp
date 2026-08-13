import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4003;

// Demo storage (in-memory). Replace with DB/queue in production.
const INQUIRIES = [];

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, inquiryCount: INQUIRIES.length });
});

// Matches frontend: POST /inquiries { name, email, message }
app.post('/inquiries', async (req, res) => {
  const { name, email, message } = req.body || {};

  if (!name || !email || !message) {
    return res.status(400).json({ message: 'name, email and message are required' });
  }

  const inquiry = {
    id: String(Date.now()),
    name,
    email,
    message,
    createdAt: new Date().toISOString()
  };

  INQUIRIES.push(inquiry);

  // Serverless wiring (Cloud Run): if configured, call it.
  // This satisfies: "Implement at least one serverless component"
  const serverlessUrl = process.env.INQUIRY_SERVERLESS_URL;
  if (serverlessUrl) {
    try {
      await fetch(serverlessUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inquiry })
      });
    } catch (err) {
      // Do not block user flow if serverless invocation fails.
      console.warn('Serverless invocation failed (ignored):', err?.message || err);
    }
  }

  return res.status(201).json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`inquiry-service listening on port ${PORT}`);
});


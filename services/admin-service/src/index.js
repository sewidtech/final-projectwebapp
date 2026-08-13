import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4004;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// Demo metric
let activeUsersCount = 42;

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true });
});

function requireAdmin(req, res) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null;
  if (!token) return res.status(401).json({ message: 'Missing token' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded?.isAdmin) return res.status(403).json({ message: 'Admin access required' });
    req.user = decoded;
    return null;
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

// Matches frontend: GET /admin/analytics-stats with Authorization: Bearer <token>
app.get('/admin/analytics-stats', (req, res) => {
  const block = requireAdmin(req, res);
  if (block) return;

  // Simulate slight fluctuation for demo
  activeUsersCount = Math.max(0, Math.floor(activeUsersCount + (Math.random() - 0.5) * 6));

  return res.json({ activeUsersCount });
});

app.listen(PORT, () => {
  console.log(`admin-service listening on port ${PORT}`);
});


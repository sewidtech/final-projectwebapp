import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

// Demo in-memory users (replace with real DB in production)
const USERS = [
  { id: 1, email: 'admin@marketplace.com', password: 'admin123', isAdmin: true },
  { id: 2, email: 'user@marketplace.com', password: 'user123', isAdmin: false }
];

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const PORT = process.env.PORT || 4001;

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true });
});

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, isAdmin: user.isAdmin },
    JWT_SECRET,
    { expiresIn: '2h' }
  );
}

function validCredentials(email, password) {
  return typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email) && typeof password === 'string' && password.length >= 6;
}

// Create a member account. This demo keeps users in memory, so a production
// version would replace USERS with a database and hash passwords.
app.post(['/auth/register', '/register'], (req, res) => {
  const { email, password } = req.body || {};
  if (!validCredentials(email, password)) {
    return res.status(400).json({ message: 'Use a valid email and a password of at least 6 characters' });
  }

  if (USERS.some(user => user.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const user = { id: USERS.length + 1, email: email.toLowerCase(), password, isAdmin: false };
  USERS.push(user);
  return res.status(201).json({ token: createToken(user), isAdmin: false });
});

app.post(['/auth/login', '/login'], (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = USERS.find(u => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password);
  if (!user) {
    return res.status(401).json({ message: 'Invalid username or security credentials' });
  }

  return res.status(200).json({ token: createToken(user), isAdmin: user.isAdmin });
});

app.listen(PORT, () => {
  console.log(`auth-service listening on port ${PORT}`);
});

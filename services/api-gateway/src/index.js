import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

function resolveServiceUrl(envKey, defaultPort) {
  return process.env[envKey] || `http://127.0.0.1:${defaultPort}`;
}

const AUTH_URL = resolveServiceUrl('AUTH_URL', 4001);
const PRODUCT_URL = resolveServiceUrl('PRODUCT_URL', 4002);
const INQUIRY_URL = resolveServiceUrl('INQUIRY_URL', 4003);
const ADMIN_URL = resolveServiceUrl('ADMIN_URL', 4004);

app.use('/api/auth', createProxyMiddleware({
  target: AUTH_URL,
  changeOrigin: true,
  pathRewrite: (path) => `/auth${path}`
}));

app.use('/api/products', createProxyMiddleware({
  target: PRODUCT_URL,
  changeOrigin: true,
  pathRewrite: (path) => `/products${path}`
}));

app.use('/api/inquiries', createProxyMiddleware({
  target: INQUIRY_URL,
  changeOrigin: true,
  pathRewrite: (path) => `/inquiries${path}`
}));

app.use('/api/admin', createProxyMiddleware({
  target: ADMIN_URL,
  changeOrigin: true,
  pathRewrite: (path) => `/admin${path}`
}));

app.get('/healthz', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`api-gateway listening on port ${PORT}`);
  console.log({ AUTH_URL, PRODUCT_URL, INQUIRY_URL, ADMIN_URL });
});


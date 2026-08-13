const express = require('express');
const app = express();
app.use(express.json());

app.post('/', (req, res) => {
  console.log('Serverless inquiry received');
  const inquiry = req.body?.inquiry || req.body;
  console.log(JSON.stringify(inquiry));
  res.json({ ok: true, receivedAt: new Date().toISOString() });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Inquiry serverless service on port ${PORT}`));

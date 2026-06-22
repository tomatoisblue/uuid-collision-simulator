const express = require('express');
const path = require('path');
const { generate } = require('./generators');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/generate', (req, res) => {
  const { pattern, count } = req.body;

  if (!pattern || typeof pattern !== 'string') {
    return res.status(400).json({ error: 'pattern を指定してください' });
  }

  const numCount = parseInt(count, 10);
  if (isNaN(numCount) || numCount < 1 || numCount > 1000000) {
    return res.status(400).json({ error: 'count は 1〜1000000 の整数で指定してください' });
  }

  try {
    const result = generate(pattern, numCount);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`UUID衝突シミュレーター起動: http://localhost:${PORT}`);
});

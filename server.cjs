require('dotenv').config();
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.API_PORT || 4000;
const geminiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || 'gemini-3-flash';

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json());

app.post('/api/ai-sensei', async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message required' });
    }

    if (!geminiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY not set' });
    }

    const genAI = new GoogleGenerativeAI(geminiKey);
    
    // Try models in order of preference
    const models = [
      geminiModel,
      'gemini-2.0-flash',
      'gemini-1.5-flash',
      'gemini-1.5-pro',
      'gemini-pro',
    ];

    let reply = null;
    let lastError = null;

    for (const model of models) {
      try {
        console.log(`[${new Date().toISOString()}] Trying model: ${model}`);
        const genModel = genAI.getGenerativeModel({ model });
        const result = await genModel.generateContent(message);
        reply = result.response.text();
        console.log(`[${new Date().toISOString()}] ✓ ${model} success - reply length: ${reply.length}`);
        break;
      } catch (modelErr) {
        lastError = modelErr;
        console.warn(`[${new Date().toISOString()}] ✗ ${model} failed:`, modelErr.message);
        continue;
      }
    }

    if (!reply) {
      throw lastError || new Error('No available Gemini model');
    }

    return res.json({ reply });

  } catch (err) {
    console.error(`[${new Date().toISOString()}] ERROR:`, err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[${new Date().toISOString()}] AI Sensei API running on http://localhost:${PORT}`);
  console.log(`Model: ${geminiModel}`);
});

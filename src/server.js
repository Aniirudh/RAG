import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Simple request logging for observability
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.info(
      `[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`,
    );
  });
  next();
});

// Mount API routes
app.use('/api', apiRouter);

// Fallback 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Global error handler (defensive)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[SIS-AI] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Sisters in Sweat AI Admin server is running on http://localhost:${PORT}`);
});


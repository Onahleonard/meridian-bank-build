import express from 'express';
import { apiRouter } from '../server/routes.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', apiRouter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    institution: 'LEOCOL Digital Bank N.A.',
    timestamp: new Date().toISOString(),
  });
});

export default app;

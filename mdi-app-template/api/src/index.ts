import express from 'express';
import cors from 'cors';
import { authMiddleware } from './middleware/auth.js';
import { startDevDatabase, stopDevDatabase, runMigrations } from './services/database.js';
import authRoutes from './routes/auth.js';
import healthRoutes from './routes/health.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Health check (no auth required)
app.use('/api/health', healthRoutes);

// Auth middleware for all /api routes
app.use('/api', authMiddleware);

// Routes
app.use('/api/auth', authRoutes);
// TODO: Add app-specific routes here
// app.use('/api/items', itemRoutes);

async function start() {
  // In dev mode, start the embedded PostgreSQL instance
  await startDevDatabase();

  // Run database migrations
  await runMigrations();

  app.listen(PORT, () => {
    console.log(`MDI App API running on http://localhost:${PORT}`);
    console.log(`Database mode: ${process.env.MODE === 'dev' ? 'embedded (dev)' : 'external (prod)'}`);
  });
}

// Graceful shutdown — stop embedded Postgres on exit
process.on('SIGINT', async () => {
  await stopDevDatabase();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await stopDevDatabase();
  process.exit(0);
});

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

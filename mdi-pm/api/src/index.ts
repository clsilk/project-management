import express from 'express';
import cors from 'cors';
import { authMiddleware } from './middleware/auth.js';
import { runMigrations } from './services/database.js';
import authRoutes from './routes/auth.js';
import healthRoutes from './routes/health.js';
import projectRoutes from './routes/projects.js';
import columnRoutes from './routes/columns.js';
import taskRoutes from './routes/tasks.js';
import memberRoutes from './routes/members.js';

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
app.use('/api/projects', projectRoutes);
app.use('/api/projects', columnRoutes);
app.use('/api/projects', memberRoutes);
app.use('/api/tasks', taskRoutes);

// Start server after migrations
runMigrations()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`MDI PM API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Migration failed, aborting startup:', err);
    process.exit(1);
  });

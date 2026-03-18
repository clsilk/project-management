import { Router, Request, Response } from 'express';

const router = Router();

/** GET /api/health — basic health check (no auth required) */
router.get('/', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;

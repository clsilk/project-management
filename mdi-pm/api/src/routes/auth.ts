import { Router, Request, Response } from 'express';

const router = Router();

/**
 * GET /api/auth/me — returns the current authenticated user.
 * In production, user info comes from the validated Entra token.
 */
router.get('/me', (req: Request, res: Response) => {
  res.json({
    user: {
      id: (req as any).userId,
      email: (req as any).email,
      displayName: (req as any).displayName,
      roles: (req as any).roles,
    },
  });
});

export default router;

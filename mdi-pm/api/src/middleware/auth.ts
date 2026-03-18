import { Request, Response, NextFunction } from 'express';

/**
 * Auth middleware — validates Entra ID bearer tokens.
 *
 * Production: Use jsonwebtoken + jwks-rsa to validate tokens against
 * Microsoft's JWKS endpoint for your tenant.
 *
 * For development, this provides a stub that sets a default user.
 * Replace with real token validation before deploying.
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  // TODO: Replace with real Entra token validation
  // const token = req.headers.authorization?.replace('Bearer ', '');
  // const decoded = jwt.verify(token, getSigningKey, { algorithms: ['RS256'] });
  // (req as any).userId = decoded.oid;
  // (req as any).email = decoded.preferred_username;
  // (req as any).roles = decoded.roles || [];

  // Dev stub — default user
  (req as any).userId = 1;
  (req as any).email = 'dev@mdi-controls.com';
  (req as any).displayName = 'Dev User';
  (req as any).roles = ['Employee', 'Admin'];

  next();
}

/**
 * Require one or more roles to access a route.
 * Usage: router.get('/admin/settings', requireRole('Admin'), handler);
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const userRoles = (req as any).roles as string[];
    if (!roles.some(r => userRoles.includes(r))) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  };
}

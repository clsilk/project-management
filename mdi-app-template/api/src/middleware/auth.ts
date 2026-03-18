import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';

const isDevMode = process.env.MODE === 'dev';
const tenantId = process.env.TENANT_ID || '';
const clientId = process.env.CLIENT_ID || '';

/**
 * JWKS client — fetches signing keys from Microsoft's Entra ID endpoint.
 * Only created in production mode.
 */
const jwksClient = !isDevMode && tenantId
  ? jwksRsa({
      jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
      cache: true,
      rateLimit: true,
    })
  : null;

function getSigningKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback): void {
  if (!jwksClient) {
    callback(new Error('JWKS client not configured'));
    return;
  }
  jwksClient.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key?.getPublicKey());
  });
}

/**
 * Auth middleware — validates Entra ID bearer tokens.
 *
 * MODE=dev:  Returns a hardcoded dev user (no token required).
 * MODE=prod: Validates the JWT against Microsoft's JWKS endpoint and
 *            extracts user identity from token claims.
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Dev mode — skip auth entirely, use stub user
  if (isDevMode) {
    (req as any).userId = 1;
    (req as any).email = 'dev@mdi-controls.com';
    (req as any).displayName = 'Dev User';
    (req as any).roles = ['Employee', 'Admin'];
    return next();
  }

  // Production — validate bearer token
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: 'No authorization token provided' });
    return;
  }

  jwt.verify(
    token,
    getSigningKey,
    {
      algorithms: ['RS256'],
      audience: clientId || undefined,
      issuer: tenantId
        ? `https://login.microsoftonline.com/${tenantId}/v2.0`
        : undefined,
    },
    (err, decoded) => {
      if (err) {
        res.status(401).json({ error: 'Invalid token' });
        return;
      }

      const claims = decoded as Record<string, any>;
      (req as any).userId = claims.oid || claims.sub;
      (req as any).email = claims.preferred_username || claims.upn || '';
      (req as any).displayName = claims.name || '';
      (req as any).roles = claims.roles || [];

      next();
    }
  );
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

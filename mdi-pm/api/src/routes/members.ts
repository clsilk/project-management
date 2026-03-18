import { Router, type Request, type Response } from 'express';
import { pool } from '../services/database.js';

const router = Router();

// GET /api/projects/:projectId/members
router.get('/:projectId/members', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);

  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member) return res.status(403).json({ error: 'Not a project member' });

  const { rows } = await pool.query(
    `SELECT pm.user_id, pm.role, pm.joined_at, u.email, u.display_name
     FROM project_members pm JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id = $1 ORDER BY pm.joined_at ASC`,
    [projectId]
  );
  res.json(rows.map(r => ({
    userId: r.user_id, email: r.email, displayName: r.display_name,
    role: r.role, joinedAt: r.joined_at,
  })));
});

// POST /api/projects/:projectId/members — add member by email
router.post('/:projectId/members', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const { email, role = 'Member' } = req.body;
  if (!email?.trim()) return res.status(400).json({ error: 'email is required' });
  if (!['Admin', 'Member', 'Viewer'].includes(role)) return res.status(400).json({ error: 'Invalid role' });

  const { rows: [requester] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!requester || requester.role !== 'Admin') return res.status(403).json({ error: 'Project admin required' });

  const { rows: [target] } = await pool.query(`SELECT id, display_name FROM users WHERE email = $1`, [email.trim()]);
  if (!target) return res.status(404).json({ error: 'User not found. They must have logged in at least once.' });

  await pool.query(
    `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (project_id, user_id) DO UPDATE SET role = $3`,
    [projectId, target.id, role]
  );
  res.status(201).json({ userId: target.id, displayName: target.display_name, email, role });
});

// PATCH /api/projects/:projectId/members/:memberId — change role
router.patch('/:projectId/members/:memberId', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const memberId = Number(req.params.memberId);
  const { role } = req.body;
  if (!['Admin', 'Member', 'Viewer'].includes(role)) return res.status(400).json({ error: 'Invalid role' });

  const { rows: [requester] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!requester || requester.role !== 'Admin') return res.status(403).json({ error: 'Project admin required' });

  await pool.query(
    `UPDATE project_members SET role = $1 WHERE project_id = $2 AND user_id = $3`,
    [role, projectId, memberId]
  );
  res.json({ ok: true });
});

// DELETE /api/projects/:projectId/members/:memberId — remove member
router.delete('/:projectId/members/:memberId', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const memberId = Number(req.params.memberId);

  const { rows: [requester] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  const isSelf = userId === memberId;
  if (!requester || (!isSelf && requester.role !== 'Admin')) {
    return res.status(403).json({ error: 'Project admin required' });
  }
  await pool.query(
    `DELETE FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, memberId]
  );
  res.status(204).end();
});

export default router;

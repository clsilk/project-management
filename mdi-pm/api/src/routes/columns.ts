import { Router, type Request, type Response } from 'express';
import { pool } from '../services/database.js';

const router = Router();

// POST /api/projects/:projectId/columns — add a column
router.post('/:projectId/columns', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'name is required' });

  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member || member.role === 'Viewer') return res.status(403).json({ error: 'Insufficient permissions' });

  const { rows: [{ max_pos }] } = await pool.query(
    `SELECT COALESCE(MAX(position), -1) AS max_pos FROM columns WHERE project_id = $1`, [projectId]
  );
  const { rows: [col] } = await pool.query(
    `INSERT INTO columns (project_id, name, position, is_default) VALUES ($1, $2, $3, false) RETURNING *`,
    [projectId, name.trim(), Number(max_pos) + 1]
  );
  res.status(201).json({
    id: col.id, projectId: col.project_id, name: col.name,
    position: col.position, isDefault: col.is_default, tasks: [],
  });
});

// PATCH /api/projects/:projectId/columns/:columnId — rename or reorder
router.patch('/:projectId/columns/:columnId', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const columnId = Number(req.params.columnId);
  const { name, position } = req.body;

  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member || member.role === 'Viewer') return res.status(403).json({ error: 'Insufficient permissions' });

  const { rows: [col] } = await pool.query(
    `UPDATE columns SET
       name     = COALESCE($1, name),
       position = COALESCE($2, position)
     WHERE id = $3 AND project_id = $4 RETURNING *`,
    [name?.trim() || null, position ?? null, columnId, projectId]
  );
  if (!col) return res.status(404).json({ error: 'Column not found' });
  res.json({ id: col.id, projectId: col.project_id, name: col.name, position: col.position, isDefault: col.is_default });
});

// DELETE /api/projects/:projectId/columns/:columnId — delete (must be empty)
router.delete('/:projectId/columns/:columnId', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.projectId);
  const columnId = Number(req.params.columnId);

  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member || member.role !== 'Admin') return res.status(403).json({ error: 'Project admin required' });

  const { rows: [{ count }] } = await pool.query(
    `SELECT COUNT(*) FROM tasks WHERE column_id = $1`, [columnId]
  );
  if (Number(count) > 0) return res.status(400).json({ error: 'Cannot delete a column with tasks. Move or delete tasks first.' });

  await pool.query(`DELETE FROM columns WHERE id = $1 AND project_id = $2`, [columnId, projectId]);
  res.status(204).end();
});

export default router;

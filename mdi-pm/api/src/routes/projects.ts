import { Router, type Request, type Response } from 'express';
import { pool } from '../services/database.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/projects — list projects visible to current user
router.get('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.description, p.created_by, p.created_at,
            pm.role AS my_role,
            COUNT(DISTINCT pm2.user_id) AS member_count,
            COUNT(DISTINCT t.id) AS task_count
     FROM projects p
     JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
     LEFT JOIN project_members pm2 ON pm2.project_id = p.id
     LEFT JOIN columns c ON c.project_id = p.id
     LEFT JOIN tasks t ON t.column_id = c.id
     GROUP BY p.id, pm.role
     ORDER BY p.created_at DESC`,
    [userId]
  );
  res.json(rows.map(r => ({
    id: r.id, name: r.name, description: r.description,
    createdBy: r.created_by, createdAt: r.created_at,
    myRole: r.my_role, memberCount: Number(r.member_count),
    taskCount: Number(r.task_count),
  })));
});

// POST /api/projects — create a project (any authenticated user)
router.post('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { name, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'name is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [project] } = await client.query(
      `INSERT INTO projects (name, description, created_by) VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), description?.trim() || null, userId]
    );
    // Creator becomes project admin
    await client.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'Admin')`,
      [project.id, userId]
    );
    // Seed default columns
    await client.query(
      `INSERT INTO columns (project_id, name, position, is_default) VALUES
       ($1, 'To Do',       0, true),
       ($1, 'In Progress', 1, true),
       ($1, 'Done',        2, true)`,
      [project.id]
    );
    await client.query('COMMIT');
    res.status(201).json({
      id: project.id, name: project.name, description: project.description,
      createdBy: project.created_by, createdAt: project.created_at, myRole: 'Admin',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// GET /api/projects/:id — project detail + columns + tasks (board data)
router.get('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.id);

  // Verify membership
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member) return res.status(403).json({ error: 'Not a member of this project' });

  const { rows: [project] } = await pool.query(
    `SELECT * FROM projects WHERE id = $1`, [projectId]
  );
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const { rows: columns } = await pool.query(
    `SELECT * FROM columns WHERE project_id = $1 ORDER BY position ASC`, [projectId]
  );

  const { rows: tasks } = await pool.query(
    `SELECT t.*, u.display_name AS assignee_display_name, u.email AS assignee_email,
            COUNT(tc.id) AS comment_count
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     LEFT JOIN task_comments tc ON tc.task_id = t.id
     WHERE t.project_id = $1
     GROUP BY t.id, u.display_name, u.email
     ORDER BY t.position ASC`,
    [projectId]
  );

  const tasksByColumn = tasks.reduce<Record<number, typeof tasks>>((acc, t) => {
    if (!acc[t.column_id]) acc[t.column_id] = [];
    acc[t.column_id].push({
      id: t.id, columnId: t.column_id, projectId: t.project_id,
      title: t.title, description: t.description,
      assigneeId: t.assignee_id, assigneeDisplayName: t.assignee_display_name,
      assigneeEmail: t.assignee_email, priority: t.priority,
      dueDate: t.due_date, position: t.position,
      createdBy: t.created_by, createdAt: t.created_at, updatedAt: t.updated_at,
      commentCount: Number(t.comment_count),
    });
    return acc;
  }, {});

  res.json({
    project: {
      id: project.id, name: project.name, description: project.description,
      createdBy: project.created_by, createdAt: project.created_at, myRole: member.role,
    },
    columns: columns.map(c => ({
      id: c.id, projectId: c.project_id, name: c.name,
      position: c.position, isDefault: c.is_default,
      tasks: tasksByColumn[c.id] || [],
    })),
  });
});

// PATCH /api/projects/:id — update project (project admin only)
router.patch('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const projectId = Number(req.params.id);
  const { name, description } = req.body;

  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, userId]
  );
  if (!member || member.role !== 'Admin') return res.status(403).json({ error: 'Project admin required' });

  const { rows: [project] } = await pool.query(
    `UPDATE projects SET name = COALESCE($1, name), description = COALESCE($2, description),
     updated_at = NOW() WHERE id = $3 RETURNING *`,
    [name?.trim() || null, description?.trim() ?? undefined, projectId]
  );
  res.json({ id: project.id, name: project.name, description: project.description });
});

// DELETE /api/projects/:id — delete project (app Admin only)
router.delete('/:id', requireRole('Admin'), async (req: Request, res: Response) => {
  await pool.query(`DELETE FROM projects WHERE id = $1`, [Number(req.params.id)]);
  res.status(204).end();
});

export default router;

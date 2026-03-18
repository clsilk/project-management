import { Router, type Request, type Response } from 'express';
import { pool } from '../services/database.js';

const router = Router();

const TASK_SELECT = `
  SELECT t.*, u.display_name AS assignee_display_name, u.email AS assignee_email,
         COUNT(tc.id) AS comment_count
  FROM tasks t
  LEFT JOIN users u ON u.id = t.assignee_id
  LEFT JOIN task_comments tc ON tc.task_id = t.id
`;

// GET /api/tasks/my — tasks assigned to current user across all projects
router.get('/my', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { rows } = await pool.query(
    `${TASK_SELECT}
     JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = $1
     WHERE t.assignee_id = $1
     GROUP BY t.id, u.display_name, u.email
     ORDER BY t.due_date ASC NULLS LAST, t.priority DESC, t.created_at DESC`,
    [userId]
  );
  res.json(rows.map(mapTask));
});

// POST /api/tasks — create task
router.post('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { columnId, title, description, assigneeId, priority, dueDate } = req.body;
  if (!columnId || !title?.trim()) return res.status(400).json({ error: 'columnId and title are required' });

  // Verify project membership
  const { rows: [col] } = await pool.query(`SELECT project_id FROM columns WHERE id = $1`, [columnId]);
  if (!col) return res.status(404).json({ error: 'Column not found' });
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [col.project_id, userId]
  );
  if (!member || member.role === 'Viewer') return res.status(403).json({ error: 'Insufficient permissions' });

  const { rows: [{ max_pos }] } = await pool.query(
    `SELECT COALESCE(MAX(position), -1) AS max_pos FROM tasks WHERE column_id = $1`, [columnId]
  );
  const { rows: [task] } = await pool.query(
    `INSERT INTO tasks (column_id, project_id, title, description, assignee_id, priority, due_date, position, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [columnId, col.project_id, title.trim(), description?.trim() || null,
     assigneeId || null, priority || 'medium', dueDate || null,
     Number(max_pos) + 1, userId]
  );
  const { rows: [full] } = await pool.query(
    `${TASK_SELECT} WHERE t.id = $1 GROUP BY t.id, u.display_name, u.email`, [task.id]
  );
  res.status(201).json(mapTask(full));
});

// PATCH /api/tasks/:id — update task fields
router.patch('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const taskId = Number(req.params.id);
  const { title, description, assigneeId, priority, dueDate } = req.body;

  const { rows: [task] } = await pool.query(`SELECT project_id FROM tasks WHERE id = $1`, [taskId]);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [task.project_id, userId]
  );
  if (!member || member.role === 'Viewer') return res.status(403).json({ error: 'Insufficient permissions' });

  await pool.query(
    `UPDATE tasks SET
       title       = COALESCE($1, title),
       description = COALESCE($2, description),
       assignee_id = CASE WHEN $3::boolean THEN $4 ELSE assignee_id END,
       priority    = COALESCE($5, priority),
       due_date    = CASE WHEN $6::boolean THEN $7 ELSE due_date END,
       updated_at  = NOW()
     WHERE id = $8`,
    [
      title?.trim() || null,
      description !== undefined ? (description?.trim() || null) : null,
      'assigneeId' in req.body, assigneeId ?? null,
      priority || null,
      'dueDate' in req.body, dueDate ?? null,
      taskId,
    ]
  );
  const { rows: [full] } = await pool.query(
    `${TASK_SELECT} WHERE t.id = $1 GROUP BY t.id, u.display_name, u.email`, [taskId]
  );
  res.json(mapTask(full));
});

// POST /api/tasks/:id/move — move task to new column/position (drag-and-drop)
router.post('/:id/move', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const taskId = Number(req.params.id);
  const { columnId, position } = req.body;
  if (columnId == null || position == null) return res.status(400).json({ error: 'columnId and position are required' });

  const { rows: [task] } = await pool.query(`SELECT project_id FROM tasks WHERE id = $1`, [taskId]);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [task.project_id, userId]
  );
  if (!member || member.role === 'Viewer') return res.status(403).json({ error: 'Insufficient permissions' });

  // Shift tasks in the destination column to make room
  await pool.query(
    `UPDATE tasks SET position = position + 1 WHERE column_id = $1 AND position >= $2 AND id != $3`,
    [columnId, position, taskId]
  );
  await pool.query(
    `UPDATE tasks SET column_id = $1, position = $2, updated_at = NOW() WHERE id = $3`,
    [columnId, position, taskId]
  );
  res.json({ ok: true });
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const taskId = Number(req.params.id);

  const { rows: [task] } = await pool.query(`SELECT project_id, created_by FROM tasks WHERE id = $1`, [taskId]);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [task.project_id, userId]
  );
  const isCreator = task.created_by === userId;
  if (!member || (member.role === 'Viewer') || (member.role === 'Member' && !isCreator)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  await pool.query(`DELETE FROM tasks WHERE id = $1`, [taskId]);
  res.status(204).end();
});

// GET /api/tasks/:id/comments
router.get('/:id/comments', async (req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT tc.*, u.display_name AS user_display_name
     FROM task_comments tc JOIN users u ON u.id = tc.user_id
     WHERE tc.task_id = $1 ORDER BY tc.created_at ASC`,
    [Number(req.params.id)]
  );
  res.json(rows.map(r => ({
    id: r.id, taskId: r.task_id, userId: r.user_id,
    userDisplayName: r.user_display_name, body: r.body, createdAt: r.created_at,
  })));
});

// POST /api/tasks/:id/comments
router.post('/:id/comments', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const taskId = Number(req.params.id);
  const { body } = req.body;
  if (!body?.trim()) return res.status(400).json({ error: 'body is required' });

  const { rows: [task] } = await pool.query(`SELECT project_id FROM tasks WHERE id = $1`, [taskId]);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { rows: [member] } = await pool.query(
    `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [task.project_id, userId]
  );
  if (!member) return res.status(403).json({ error: 'Not a project member' });

  const { rows: [comment] } = await pool.query(
    `INSERT INTO task_comments (task_id, user_id, body) VALUES ($1, $2, $3) RETURNING *`,
    [taskId, userId, body.trim()]
  );
  const { rows: [u] } = await pool.query(`SELECT display_name FROM users WHERE id = $1`, [userId]);
  res.status(201).json({
    id: comment.id, taskId: comment.task_id, userId: comment.user_id,
    userDisplayName: u.display_name, body: comment.body, createdAt: comment.created_at,
  });
});

function mapTask(r: Record<string, unknown>) {
  return {
    id: r.id, columnId: r.column_id, projectId: r.project_id,
    title: r.title, description: r.description,
    assigneeId: r.assignee_id, assigneeDisplayName: r.assignee_display_name,
    assigneeEmail: r.assignee_email, priority: r.priority,
    dueDate: r.due_date, position: r.position,
    createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at,
    commentCount: Number(r.comment_count),
  };
}

export default router;

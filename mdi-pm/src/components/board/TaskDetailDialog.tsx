import { useEffect, useState } from 'react';
import {
  Dialog, DialogSurface, DialogTitle, DialogBody, DialogContent, DialogActions,
  Button, Text, Badge, Input, Textarea, Select, Field, Spinner, Avatar,
  Divider, tokens,
} from '@fluentui/react-components';
import {
  Delete24Regular, Flag16Regular, CalendarLtr16Regular, Person16Regular,
} from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import { useAuth } from '../../hooks/useAuth';
import type { Task, TaskComment, ProjectMember } from '../../types';

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
const PRIORITY_COLOR: Record<string, 'danger' | 'warning' | 'informative' | 'subtle'> = {
  critical: 'danger', high: 'warning', medium: 'informative', low: 'subtle',
};

interface Props {
  task: Task | null;
  members: ProjectMember[];
  canEdit: boolean;
  onClose: () => void;
  onUpdate: (updated: Task) => void;
  onDelete: (taskId: number) => void;
}

export default function TaskDetailDialog({ task, members, canEdit, onClose, onUpdate, onDelete }: Props) {
  const { currentUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority);
    setAssigneeId(task.assigneeId ? String(task.assigneeId) : '');
    setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
    setEditing(false);
    setCommentsLoading(true);
    api.get<TaskComment[]>(`/tasks/${task.id}/comments`)
      .then(setComments)
      .finally(() => setCommentsLoading(false));
  }, [task?.id]);

  if (!task) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.patch<Task>(`/tasks/${task.id}`, {
        title, description: description || null,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        priority, dueDate: dueDate || null,
      });
      onUpdate(updated);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      const comment = await api.post<TaskComment>(`/tasks/${task.id}/comments`, { body: newComment });
      setComments(prev => [...prev, comment]);
      setNewComment('');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    await api.delete(`/tasks/${task.id}`);
    onDelete(task.id);
    onClose();
  };

  return (
    <Dialog open={!!task} onOpenChange={(_, d) => { if (!d.open) onClose(); }}>
      <DialogSurface style={{ minWidth: 560, maxWidth: 680 }}>
        <DialogBody>
          <DialogTitle>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              {editing ? (
                <Input
                  value={title}
                  onChange={(_, d) => setTitle(d.value)}
                  style={{ flex: 1 }}
                  autoFocus
                />
              ) : (
                <Text size={500} weight="semibold">{task.title}</Text>
              )}
              {canEdit && !editing && (
                <Button size="small" appearance="subtle" onClick={() => setEditing(true)}>Edit</Button>
              )}
            </div>
          </DialogTitle>

          <DialogContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Meta fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="Priority">
                  {editing ? (
                    <Select value={priority} onChange={(_, d) => setPriority(d.value)}>
                      {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </Select>
                  ) : (
                    <div style={{ marginTop: 4 }}>
                      <Badge appearance="tint" color={PRIORITY_COLOR[task.priority]} icon={<Flag16Regular />}>
                        {task.priority}
                      </Badge>
                    </div>
                  )}
                </Field>

                <Field label="Assignee">
                  {editing ? (
                    <Select value={assigneeId} onChange={(_, d) => setAssigneeId(d.value)}>
                      <option value="">Unassigned</option>
                      {members.map(m => (
                        <option key={m.userId} value={m.userId}>{m.displayName}</option>
                      ))}
                    </Select>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      {task.assigneeDisplayName ? (
                        <>
                          <Avatar name={task.assigneeDisplayName} size={20} />
                          <Text size={300}>{task.assigneeDisplayName}</Text>
                        </>
                      ) : (
                        <Text size={300} style={{ color: tokens.colorNeutralForeground3 }}>Unassigned</Text>
                      )}
                    </div>
                  )}
                </Field>

                <Field label="Due Date">
                  {editing ? (
                    <Input type="date" value={dueDate} onChange={(_, d) => setDueDate(d.value)} />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      {task.dueDate ? (
                        <>
                          <CalendarLtr16Regular style={{ color: tokens.colorNeutralForeground3 }} />
                          <Text size={300}>{new Date(task.dueDate).toLocaleDateString()}</Text>
                        </>
                      ) : (
                        <Text size={300} style={{ color: tokens.colorNeutralForeground3 }}>No due date</Text>
                      )}
                    </div>
                  )}
                </Field>

                <Field label="Created">
                  <Text size={300} style={{ marginTop: 4, color: tokens.colorNeutralForeground3 }}>
                    {new Date(task.createdAt).toLocaleDateString()}
                  </Text>
                </Field>
              </div>

              {/* Description */}
              <Field label="Description">
                {editing ? (
                  <Textarea
                    value={description}
                    onChange={(_, d) => setDescription(d.value)}
                    placeholder="Add a description..."
                    rows={4}
                  />
                ) : (
                  <Text size={300} style={{ color: task.description ? undefined : tokens.colorNeutralForeground3 }}>
                    {task.description || 'No description.'}
                  </Text>
                )}
              </Field>

              {editing && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button appearance="primary" onClick={handleSave} disabled={saving || !title.trim()}>
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                  <Button appearance="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                </div>
              )}

              <Divider />

              {/* Comments */}
              <div>
                <Text size={300} weight="semibold" style={{ display: 'block', marginBottom: 12 }}>
                  Comments ({comments.length})
                </Text>
                {commentsLoading ? (
                  <Spinner size="tiny" label="Loading comments..." />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
                    {comments.map(c => (
                      <div key={c.id} style={{ display: 'flex', gap: 10 }}>
                        <Avatar name={c.userDisplayName} size={28} />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', marginBottom: 2 }}>
                            <Text size={200} weight="semibold">{c.userDisplayName}</Text>
                            <Text size={100} style={{ color: tokens.colorNeutralForeground3 }}>
                              {new Date(c.createdAt).toLocaleString()}
                            </Text>
                          </div>
                          <Text size={300}>{c.body}</Text>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <Avatar name={currentUser?.displayName} size={28} />
                  <div style={{ flex: 1, display: 'flex', gap: 8 }}>
                    <Textarea
                      value={newComment}
                      onChange={(_, d) => setNewComment(d.value)}
                      placeholder="Add a comment..."
                      rows={2}
                      style={{ flex: 1 }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handlePostComment();
                      }}
                    />
                    <Button
                      appearance="primary"
                      size="small"
                      onClick={handlePostComment}
                      disabled={!newComment.trim() || postingComment}
                    >
                      Post
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>

          <DialogActions>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              {canEdit ? (
                confirmDelete ? (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Text size={200} style={{ color: tokens.colorPaletteRedForeground1 }}>Delete this task?</Text>
                    <Button appearance="primary" style={{ background: tokens.colorPaletteRedBackground3 }} onClick={handleDelete}>
                      Confirm Delete
                    </Button>
                    <Button appearance="secondary" size="small" onClick={() => setConfirmDelete(false)}>Cancel</Button>
                  </div>
                ) : (
                  <Button
                    appearance="subtle"
                    icon={<Delete24Regular />}
                    onClick={() => setConfirmDelete(true)}
                    style={{ color: tokens.colorPaletteRedForeground1 }}
                  >
                    Delete
                  </Button>
                )
              ) : <div />}
              <Button appearance="secondary" onClick={onClose}>Close</Button>
            </div>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

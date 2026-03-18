import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, type DropResult } from '@hello-pangea/dnd';
import {
  Text, Button, Spinner, tokens, Input, Badge,
  Dialog, DialogTrigger, DialogSurface, DialogTitle, DialogBody,
  DialogContent, DialogActions, Field, Textarea, Select,
  Menu, MenuTrigger, MenuList, MenuItem, MenuPopover,
} from '@fluentui/react-components';
import {
  Add24Regular, MoreHorizontal24Regular, People24Regular,
  ArrowLeft24Regular, Delete24Regular,
} from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import { useAuth } from '../../hooks/useAuth';
import TaskCard from './TaskCard';
import TaskDetailDialog from './TaskDetailDialog';
import type { Board, Column, Task, ProjectMember } from '../../types';

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [board, setBoard] = useState<Board | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Add column state
  const [addColOpen, setAddColOpen] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [addingCol, setAddingCol] = useState(false);

  // Add task state
  const [addTaskCol, setAddTaskCol] = useState<number | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('medium');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const myRole = board?.project.myRole;
  const canEdit = myRole === 'Admin' || myRole === 'Member';

  useEffect(() => {
    Promise.all([
      api.get<Board>(`/projects/${id}`),
      api.get<ProjectMember[]>(`/projects/${id}/members`),
    ]).then(([b, m]) => {
      setBoard(b);
      setMembers(m);
    }).finally(() => setLoading(false));
  }, [id]);

  const onDragEnd = useCallback(async (result: DropResult) => {
    if (!result.destination || !board) return;
    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const taskId = Number(draggableId);
    const destColId = Number(destination.droppableId);

    // Optimistic update
    setBoard(prev => {
      if (!prev) return prev;
      const columns = prev.columns.map(col => ({ ...col, tasks: [...col.tasks] }));
      let movedTask: Task | undefined;
      for (const col of columns) {
        const idx = col.tasks.findIndex(t => t.id === taskId);
        if (idx !== -1) { [movedTask] = col.tasks.splice(idx, 1); break; }
      }
      if (!movedTask) return prev;
      movedTask = { ...movedTask, columnId: destColId, position: destination.index };
      const destCol = columns.find(c => c.id === destColId);
      destCol?.tasks.splice(destination.index, 0, movedTask);
      return { ...prev, columns };
    });

    try {
      await api.post(`/tasks/${taskId}/move`, { columnId: destColId, position: destination.index });
    } catch {
      // Revert on failure
      const b = await api.get<Board>(`/projects/${id}`);
      setBoard(b);
    }
  }, [board, id]);

  const handleAddColumn = async () => {
    if (!newColName.trim()) return;
    setAddingCol(true);
    try {
      const col = await api.post<Column & { tasks: Task[] }>(`/projects/${id}/columns`, { name: newColName });
      setBoard(prev => prev ? { ...prev, columns: [...prev.columns, col] } : prev);
      setNewColName('');
      setAddColOpen(false);
    } finally {
      setAddingCol(false);
    }
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim() || !addTaskCol) return;
    setAddingTask(true);
    try {
      const task = await api.post<Task>('/tasks', {
        columnId: addTaskCol,
        title: newTaskTitle,
        priority: newTaskPriority,
        assigneeId: newTaskAssignee ? Number(newTaskAssignee) : undefined,
        dueDate: newTaskDue || undefined,
      });
      setBoard(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map(col =>
            col.id === addTaskCol ? { ...col, tasks: [...col.tasks, task] } : col
          ),
        };
      });
      setAddTaskCol(null);
      setNewTaskTitle('');
      setNewTaskPriority('medium');
      setNewTaskAssignee('');
      setNewTaskDue('');
    } finally {
      setAddingTask(false);
    }
  };

  const handleTaskUpdate = (updated: Task) => {
    setBoard(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        columns: prev.columns.map(col => ({
          ...col,
          tasks: col.tasks.map(t => t.id === updated.id ? updated : t),
        })),
      };
    });
    setSelectedTask(updated);
  };

  const handleTaskDelete = (taskId: number) => {
    setBoard(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        columns: prev.columns.map(col => ({
          ...col,
          tasks: col.tasks.filter(t => t.id !== taskId),
        })),
      };
    });
  };

  const handleDeleteColumn = async (colId: number) => {
    await api.delete(`/projects/${id}/columns/${colId}`);
    setBoard(prev => prev ? { ...prev, columns: prev.columns.filter(c => c.id !== colId) } : prev);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spinner label="Loading board..." />
      </div>
    );
  }

  if (!board) return <Text>Project not found.</Text>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Board header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
        background: tokens.colorNeutralBackground1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button
            appearance="subtle"
            icon={<ArrowLeft24Regular />}
            onClick={() => navigate('/projects')}
            size="small"
          />
          <div>
            <Text size={500} weight="semibold">{board.project.name}</Text>
            {board.project.description && (
              <Text size={200} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
                {board.project.description}
              </Text>
            )}
          </div>
          <Badge appearance="tint" color="brand">{myRole}</Badge>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            appearance="subtle"
            icon={<People24Regular />}
            onClick={() => navigate(`/projects/${id}/members`)}
            size="small"
          >
            {members.length} Member{members.length !== 1 ? 's' : ''}
          </Button>
          {canEdit && (
            <Dialog open={addColOpen} onOpenChange={(_, d) => setAddColOpen(d.open)}>
              <DialogTrigger>
                <Button appearance="subtle" icon={<Add24Regular />} size="small">Add Column</Button>
              </DialogTrigger>
              <DialogSurface style={{ maxWidth: 360 }}>
                <DialogBody>
                  <DialogTitle>Add Column</DialogTitle>
                  <DialogContent>
                    <Field label="Column Name" style={{ marginTop: 8 }}>
                      <Input
                        value={newColName}
                        onChange={(_, d) => setNewColName(d.value)}
                        placeholder="e.g. In Review"
                        autoFocus
                      />
                    </Field>
                  </DialogContent>
                  <DialogActions>
                    <Button appearance="secondary" onClick={() => setAddColOpen(false)}>Cancel</Button>
                    <Button
                      appearance="primary"
                      onClick={handleAddColumn}
                      disabled={!newColName.trim() || addingCol}
                    >
                      {addingCol ? 'Adding...' : 'Add'}
                    </Button>
                  </DialogActions>
                </DialogBody>
              </DialogSurface>
            </Dialog>
          )}
        </div>
      </div>

      {/* Kanban board */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{
          display: 'flex', gap: 16, padding: 20,
          overflowX: 'auto', flex: 1, alignItems: 'flex-start',
        }}>
          {board.columns.map(col => (
            <div
              key={col.id}
              style={{
                width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column',
                background: tokens.colorNeutralBackground3,
                borderRadius: 8, overflow: 'hidden',
              }}
            >
              {/* Column header */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 12px',
                borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Text size={300} weight="semibold">{col.name}</Text>
                  <Badge appearance="filled" color="informative" size="small">
                    {col.tasks.length}
                  </Badge>
                </div>
                {canEdit && (
                  <Menu>
                    <MenuTrigger>
                      <Button appearance="subtle" size="small" icon={<MoreHorizontal24Regular />} />
                    </MenuTrigger>
                    <MenuPopover>
                      <MenuList>
                        <MenuItem
                          icon={<Add24Regular />}
                          onClick={() => setAddTaskCol(col.id)}
                        >
                          Add Task
                        </MenuItem>
                        {!col.isDefault && col.tasks.length === 0 && (
                          <MenuItem
                            icon={<Delete24Regular />}
                            onClick={() => handleDeleteColumn(col.id)}
                            style={{ color: tokens.colorPaletteRedForeground1 }}
                          >
                            Delete Column
                          </MenuItem>
                        )}
                      </MenuList>
                    </MenuPopover>
                  </Menu>
                )}
              </div>

              {/* Task list */}
              <Droppable droppableId={String(col.id)}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={{
                      padding: 10,
                      minHeight: 80,
                      flex: 1,
                      background: snapshot.isDraggingOver
                        ? tokens.colorBrandBackground2
                        : 'transparent',
                      transition: 'background 0.1s',
                    }}
                  >
                    {col.tasks.map((task, index) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        index={index}
                        onClick={setSelectedTask}
                      />
                    ))}
                    {provided.placeholder}

                    {/* Quick add task */}
                    {canEdit && addTaskCol === col.id ? (
                      <div style={{
                        background: tokens.colorNeutralBackground1,
                        borderRadius: 6, padding: 12,
                        display: 'flex', flexDirection: 'column', gap: 8,
                      }}>
                        <Input
                          placeholder="Task title"
                          value={newTaskTitle}
                          onChange={(_, d) => setNewTaskTitle(d.value)}
                          autoFocus
                          onKeyDown={e => { if (e.key === 'Escape') setAddTaskCol(null); }}
                        />
                        <Select
                          value={newTaskPriority}
                          onChange={(_, d) => setNewTaskPriority(d.value)}
                          size="small"
                        >
                          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                        </Select>
                        <Select
                          value={newTaskAssignee}
                          onChange={(_, d) => setNewTaskAssignee(d.value)}
                          size="small"
                        >
                          <option value="">Unassigned</option>
                          {members.map(m => (
                            <option key={m.userId} value={m.userId}>{m.displayName}</option>
                          ))}
                        </Select>
                        <Input
                          type="date"
                          size="small"
                          value={newTaskDue}
                          onChange={(_, d) => setNewTaskDue(d.value)}
                          placeholder="Due date (optional)"
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Button
                            appearance="primary"
                            size="small"
                            onClick={handleAddTask}
                            disabled={!newTaskTitle.trim() || addingTask}
                          >
                            Add
                          </Button>
                          <Button appearance="secondary" size="small" onClick={() => setAddTaskCol(null)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : canEdit ? (
                      <Button
                        appearance="subtle"
                        icon={<Add24Regular />}
                        size="small"
                        style={{ width: '100%', justifyContent: 'flex-start', color: tokens.colorNeutralForeground3 }}
                        onClick={() => setAddTaskCol(col.id)}
                      >
                        Add task
                      </Button>
                    ) : null}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {/* Task detail dialog */}
      <TaskDetailDialog
        task={selectedTask}
        members={members}
        canEdit={canEdit}
        onClose={() => setSelectedTask(null)}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
      />

      {/* Add task dialog for when triggered from column menu */}
      <Dialog
        open={addTaskCol !== null && !board.columns.find(c => c.id === addTaskCol)}
        onOpenChange={(_, d) => { if (!d.open) setAddTaskCol(null); }}
      >
      </Dialog>
    </div>
  );
}

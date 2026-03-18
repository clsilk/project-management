import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Text, Badge, Card, Spinner, tokens,
  Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell,
  Avatar,
} from '@fluentui/react-components';
import {
  CalendarLtr16Regular, Flag16Regular,
} from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import { useAuth } from '../../hooks/useAuth';
import type { Task } from '../../types';

const PRIORITY_COLOR: Record<string, 'danger' | 'warning' | 'informative' | 'subtle'> = {
  critical: 'danger',
  high: 'warning',
  medium: 'informative',
  low: 'subtle',
};

export default function MyWorkPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Task[]>('/tasks/my').then(setTasks).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spinner label="Loading your tasks..." />
      </div>
    );
  }

  const overdue = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date());
  const upcoming = tasks.filter(t => !t.dueDate || new Date(t.dueDate) >= new Date());

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <Text size={700} weight="semibold">
          My Work
        </Text>
        <Text size={300} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
          Welcome back, {currentUser?.displayName}. You have {tasks.length} task{tasks.length !== 1 ? 's' : ''} assigned to you.
        </Text>
      </div>

      {tasks.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 48 }}>
          <Text size={400} style={{ color: tokens.colorNeutralForeground3 }}>
            No tasks assigned to you. Check the project boards to pick something up.
          </Text>
        </Card>
      ) : (
        <>
          {overdue.length > 0 && (
            <section style={{ marginBottom: 32 }}>
              <Text size={400} weight="semibold" style={{ color: tokens.colorPaletteRedForeground1, display: 'block', marginBottom: 8 }}>
                Overdue ({overdue.length})
              </Text>
              <TaskTable tasks={overdue} navigate={navigate} />
            </section>
          )}
          <section>
            <Text size={400} weight="semibold" style={{ display: 'block', marginBottom: 8 }}>
              Assigned to me ({upcoming.length})
            </Text>
            <TaskTable tasks={upcoming} navigate={navigate} />
          </section>
        </>
      )}
    </div>
  );
}

function TaskTable({ tasks, navigate }: { tasks: Task[]; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Task</TableHeaderCell>
            <TableHeaderCell style={{ width: 110 }}>Priority</TableHeaderCell>
            <TableHeaderCell style={{ width: 130 }}>Due Date</TableHeaderCell>
            <TableHeaderCell style={{ width: 60 }}>Comments</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map(task => (
            <TableRow
              key={task.id}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/projects/${task.projectId}/board`)}
            >
              <TableCell>
                <Text size={300} weight="medium">{task.title}</Text>
              </TableCell>
              <TableCell>
                <Badge
                  appearance="tint"
                  color={PRIORITY_COLOR[task.priority] || 'subtle'}
                  icon={<Flag16Regular />}
                >
                  {task.priority}
                </Badge>
              </TableCell>
              <TableCell>
                {task.dueDate ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CalendarLtr16Regular
                      style={{
                        color: new Date(task.dueDate) < new Date()
                          ? tokens.colorPaletteRedForeground1
                          : tokens.colorNeutralForeground3,
                      }}
                    />
                    <Text size={200} style={{
                      color: new Date(task.dueDate) < new Date()
                        ? tokens.colorPaletteRedForeground1
                        : tokens.colorNeutralForeground2,
                    }}>
                      {new Date(task.dueDate).toLocaleDateString()}
                    </Text>
                  </div>
                ) : (
                  <Text size={200} style={{ color: tokens.colorNeutralForeground4 }}>—</Text>
                )}
              </TableCell>
              <TableCell>
                <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                  {task.commentCount ?? 0}
                </Text>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

import { useEffect, useState } from 'react';
import {
  Text, Button, Card, Spinner, tokens, Badge,
  Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell,
} from '@fluentui/react-components';
import { Delete24Regular } from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import type { Project } from '../../types';

export default function AdminPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  useEffect(() => {
    api.get<Project[]>('/projects').then(setProjects).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    await api.delete(`/projects/${id}`);
    setProjects(prev => prev.filter(p => p.id !== id));
    setConfirmDelete(null);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spinner label="Loading..." />
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <Text size={700} weight="semibold" style={{ display: 'block', marginBottom: 8 }}>Admin</Text>
      <Text size={300} style={{ color: tokens.colorNeutralForeground3, display: 'block', marginBottom: 24 }}>
        Manage all projects across MDI PM.
      </Text>

      <Text size={400} weight="semibold" style={{ display: 'block', marginBottom: 12 }}>
        All Projects ({projects.length})
      </Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Project</TableHeaderCell>
              <TableHeaderCell style={{ width: 100 }}>Members</TableHeaderCell>
              <TableHeaderCell style={{ width: 100 }}>Tasks</TableHeaderCell>
              <TableHeaderCell style={{ width: 130 }}>Created</TableHeaderCell>
              <TableHeaderCell style={{ width: 80 }} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map(p => (
              <TableRow key={p.id}>
                <TableCell>
                  <Text size={300} weight="medium">{p.name}</Text>
                  {p.description && (
                    <Text size={200} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
                      {p.description}
                    </Text>
                  )}
                </TableCell>
                <TableCell>
                  <Text size={300}>{p.memberCount ?? 0}</Text>
                </TableCell>
                <TableCell>
                  <Text size={300}>{p.taskCount ?? 0}</Text>
                </TableCell>
                <TableCell>
                  <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                    {new Date(p.createdAt).toLocaleDateString()}
                  </Text>
                </TableCell>
                <TableCell>
                  {confirmDelete === p.id ? (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Button
                        size="small"
                        appearance="primary"
                        style={{ background: tokens.colorPaletteRedBackground3 }}
                        onClick={() => handleDelete(p.id)}
                      >
                        Confirm
                      </Button>
                      <Button size="small" appearance="secondary" onClick={() => setConfirmDelete(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      appearance="subtle"
                      icon={<Delete24Regular />}
                      size="small"
                      style={{ color: tokens.colorPaletteRedForeground1 }}
                      onClick={() => setConfirmDelete(p.id)}
                      title="Delete project"
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

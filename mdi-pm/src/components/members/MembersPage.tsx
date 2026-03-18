import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Text, Button, Card, Spinner, tokens, Input, Badge,
  Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell,
  Select, Field, Avatar,
  Dialog, DialogTrigger, DialogSurface, DialogTitle, DialogBody,
  DialogContent, DialogActions,
} from '@fluentui/react-components';
import {
  ArrowLeft24Regular, Add24Regular, Delete24Regular,
} from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import { useAuth } from '../../hooks/useAuth';
import type { ProjectMember } from '../../types';

const ROLES = ['Admin', 'Member', 'Viewer'] as const;

export default function MembersPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Member');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    api.get<ProjectMember[]>(`/projects/${id}/members`).then(m => {
      setMembers(m);
      const me = m.find(x => x.userId === currentUser?.id);
      setMyRole(me?.role || '');
    }).finally(() => setLoading(false));
  }, [id, currentUser?.id]);

  const isAdmin = myRole === 'Admin';

  const handleAdd = async () => {
    if (!email.trim()) return;
    setAdding(true);
    setAddError('');
    try {
      const m = await api.post<ProjectMember>(`/projects/${id}/members`, { email, role });
      setMembers(prev => [...prev, m]);
      setAddOpen(false);
      setEmail('');
      setRole('Member');
    } catch (e: unknown) {
      setAddError((e as { error?: string })?.error || 'Failed to add member');
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (memberId: number, newRole: string) => {
    await api.patch(`/projects/${id}/members/${memberId}`, { role: newRole });
    setMembers(prev => prev.map(m => m.userId === memberId ? { ...m, role: newRole as ProjectMember['role'] } : m));
  };

  const handleRemove = async (memberId: number) => {
    await api.delete(`/projects/${id}/members/${memberId}`);
    setMembers(prev => prev.filter(m => m.userId !== memberId));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spinner label="Loading members..." />
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Button appearance="subtle" icon={<ArrowLeft24Regular />} onClick={() => navigate(`/projects/${id}/board`)} />
        <div>
          <Text size={600} weight="semibold">Members</Text>
          <Text size={300} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
            {members.length} member{members.length !== 1 ? 's' : ''}
          </Text>
        </div>
        {isAdmin && (
          <Dialog open={addOpen} onOpenChange={(_, d) => setAddOpen(d.open)}>
            <DialogTrigger>
              <Button appearance="primary" icon={<Add24Regular />} style={{ marginLeft: 'auto' }}>Add Member</Button>
            </DialogTrigger>
            <DialogSurface style={{ maxWidth: 400 }}>
              <DialogBody>
                <DialogTitle>Add Member</DialogTitle>
                <DialogContent>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                    <Field label="Email" required>
                      <Input
                        value={email}
                        onChange={(_, d) => setEmail(d.value)}
                        placeholder="user@mdi-controls.com"
                        type="email"
                        autoFocus
                      />
                    </Field>
                    <Field label="Role">
                      <Select value={role} onChange={(_, d) => setRole(d.value)}>
                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                      </Select>
                    </Field>
                    {addError && (
                      <Text size={200} style={{ color: tokens.colorPaletteRedForeground1 }}>{addError}</Text>
                    )}
                  </div>
                </DialogContent>
                <DialogActions>
                  <Button appearance="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
                  <Button appearance="primary" onClick={handleAdd} disabled={!email.trim() || adding}>
                    {adding ? 'Adding...' : 'Add'}
                  </Button>
                </DialogActions>
              </DialogBody>
            </DialogSurface>
          </Dialog>
        )}
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Member</TableHeaderCell>
              <TableHeaderCell style={{ width: 140 }}>Role</TableHeaderCell>
              <TableHeaderCell style={{ width: 130 }}>Joined</TableHeaderCell>
              {isAdmin && <TableHeaderCell style={{ width: 60 }} />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map(m => (
              <TableRow key={m.userId}>
                <TableCell>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={m.displayName} size={32} />
                    <div>
                      <Text size={300} weight="medium">{m.displayName}</Text>
                      <Text size={200} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
                        {m.email}
                      </Text>
                    </div>
                    {m.userId === currentUser?.id && (
                      <Badge appearance="tint" size="small">You</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {isAdmin && m.userId !== currentUser?.id ? (
                    <Select
                      value={m.role}
                      onChange={(_, d) => handleRoleChange(m.userId, d.value)}
                      size="small"
                    >
                      {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </Select>
                  ) : (
                    <Badge appearance="tint" color={m.role === 'Admin' ? 'brand' : 'subtle'}>
                      {m.role}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                    {new Date(m.joinedAt).toLocaleDateString()}
                  </Text>
                </TableCell>
                {isAdmin && (
                  <TableCell>
                    {m.userId !== currentUser?.id && (
                      <Button
                        appearance="subtle"
                        icon={<Delete24Regular />}
                        size="small"
                        onClick={() => handleRemove(m.userId)}
                        style={{ color: tokens.colorPaletteRedForeground1 }}
                        title="Remove member"
                      />
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

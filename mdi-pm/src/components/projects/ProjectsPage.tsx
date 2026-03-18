import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Text, Button, Card, Spinner, tokens, Input, Textarea, Badge,
  Dialog, DialogTrigger, DialogSurface, DialogTitle, DialogBody,
  DialogActions, DialogContent, Field,
} from '@fluentui/react-components';
import {
  Add24Regular, Board24Regular, People16Regular, Checkbox116Regular,
} from '@fluentui/react-icons';
import { api } from '../../services/apiClient';
import type { Project } from '../../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    api.get<Project[]>('/projects').then(setProjects).finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const project = await api.post<Project>('/projects', { name, description });
      setProjects(prev => [project, ...prev]);
      setDialogOpen(false);
      setName('');
      setDescription('');
      navigate(`/projects/${project.id}/board`);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spinner label="Loading projects..." />
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Text size={700} weight="semibold">Projects</Text>
          <Text size={300} style={{ display: 'block', color: tokens.colorNeutralForeground3 }}>
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </Text>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(_, d) => setDialogOpen(d.open)}>
          <DialogTrigger>
            <Button appearance="primary" icon={<Add24Regular />}>New Project</Button>
          </DialogTrigger>
          <DialogSurface>
            <DialogBody>
              <DialogTitle>New Project</DialogTitle>
              <DialogContent>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
                  <Field label="Project Name" required>
                    <Input
                      value={name}
                      onChange={(_, d) => setName(d.value)}
                      placeholder="e.g. Website Redesign"
                      autoFocus
                    />
                  </Field>
                  <Field label="Description">
                    <Textarea
                      value={description}
                      onChange={(_, d) => setDescription(d.value)}
                      placeholder="What is this project about?"
                      rows={3}
                    />
                  </Field>
                </div>
              </DialogContent>
              <DialogActions>
                <Button appearance="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button
                  appearance="primary"
                  onClick={handleCreate}
                  disabled={!name.trim() || creating}
                >
                  {creating ? 'Creating...' : 'Create Project'}
                </Button>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 64 }}>
          <Board24Regular style={{ fontSize: 48, color: tokens.colorNeutralForeground3, marginBottom: 16 }} />
          <Text size={400} weight="semibold" style={{ display: 'block', marginBottom: 8 }}>No projects yet</Text>
          <Text size={300} style={{ color: tokens.colorNeutralForeground3, display: 'block', marginBottom: 24 }}>
            Create your first project to get started.
          </Text>
          <Button appearance="primary" icon={<Add24Regular />} onClick={() => setDialogOpen(true)}>
            New Project
          </Button>
        </Card>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 16,
        }}>
          {projects.map(project => (
            <Card
              key={project.id}
              style={{ cursor: 'pointer', padding: 20 }}
              onClick={() => navigate(`/projects/${project.id}/board`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <Text size={400} weight="semibold">{project.name}</Text>
                <Badge appearance="tint" color="brand" size="small">{project.myRole}</Badge>
              </div>
              {project.description && (
                <Text size={300} style={{ color: tokens.colorNeutralForeground3, display: 'block', marginBottom: 16 }}>
                  {project.description}
                </Text>
              )}
              <div style={{ display: 'flex', gap: 16, marginTop: 'auto', paddingTop: 12, borderTop: `1px solid ${tokens.colorNeutralStroke2}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <People16Regular style={{ color: tokens.colorNeutralForeground3 }} />
                  <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                    {project.memberCount ?? 0} member{project.memberCount !== 1 ? 's' : ''}
                  </Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Checkbox116Regular style={{ color: tokens.colorNeutralForeground3 }} />
                  <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
                    {project.taskCount ?? 0} task{project.taskCount !== 1 ? 's' : ''}
                  </Text>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

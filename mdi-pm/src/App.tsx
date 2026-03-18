import { Routes, Route, Navigate } from 'react-router-dom';
import { Spinner } from '@fluentui/react-components';
import { AuthContext, useAuthProvider } from './hooks/useAuth';
import AppShell from './components/layout/AppShell';
import MyWorkPage from './components/mywork/MyWorkPage';
import ProjectsPage from './components/projects/ProjectsPage';
import BoardPage from './components/board/BoardPage';
import MembersPage from './components/members/MembersPage';
import AdminPage from './components/admin/AdminPage';

export default function App() {
  const auth = useAuthProvider();

  if (auth.loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spinner size="large" label="Loading..." />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={auth}>
      <AppShell>
        <Routes>
          <Route path="/" element={<MyWorkPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id/board" element={<BoardPage />} />
          <Route path="/projects/:id/members" element={<MembersPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AuthContext.Provider>
  );
}

import { Routes, Route, Navigate } from 'react-router-dom';
import { Spinner } from '@fluentui/react-components';
import { AuthContext, useAuthProvider } from './hooks/useAuth';
import AppShell from './components/layout/AppShell';
import HomePage from './components/home/HomePage';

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
          <Route path="/" element={<HomePage />} />
          {/* Add app-specific routes here */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AuthContext.Provider>
  );
}

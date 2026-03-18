import { type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Tab, TabList, Text, Avatar, Button, tokens,
} from '@fluentui/react-components';
import {
  Settings24Regular,
  WeatherSunny20Regular, WeatherMoon20Regular,
  TaskListSquareLtr24Regular, GridDots24Regular, Person24Regular,
} from '@fluentui/react-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export default function AppShell({ children }: { children: ReactNode }) {
  const { currentUser, hasRole } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveTab = (): string => {
    if (location.pathname.startsWith('/admin')) return '';
    if (location.pathname.startsWith('/projects')) return 'projects';
    return 'my-work';
  };

  const handleTabSelect = (_e: unknown, data: { value: unknown }) => {
    const tab = data.value as string;
    if (tab === 'my-work') navigate('/');
    if (tab === 'projects') navigate('/projects');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Top bar — MDI brand green */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 16px', background: tokens.colorBrandBackground,
        color: tokens.colorNeutralForegroundOnBrand, minHeight: 48,
      }}>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => navigate('/')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate('/'); }}
          title="Go to My Work"
        >
          <img
            src="/mdi-logo.svg"
            alt="MDI"
            style={{ height: 28, filter: 'brightness(0) invert(1)' }}
          />
          <Text size={500} weight="semibold" style={{ color: tokens.colorNeutralForegroundOnBrand }}>
            MDI PM
          </Text>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {hasRole('Admin') && (
            <Button
              size="small"
              appearance="subtle"
              icon={<Settings24Regular />}
              onClick={() => navigate('/admin')}
              title="Admin"
              style={{
                color: tokens.colorNeutralForegroundOnBrand, minWidth: 'auto',
                ...(location.pathname.startsWith('/admin') ? { background: 'rgba(255,255,255,0.2)' } : {}),
              }}
            >
              Admin
            </Button>
          )}
          <Button
            size="small"
            appearance="subtle"
            icon={isDark ? <WeatherSunny20Regular /> : <WeatherMoon20Regular />}
            onClick={toggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{ color: tokens.colorNeutralForegroundOnBrand, minWidth: 'auto' }}
          />
          {currentUser && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar name={currentUser.displayName} size={28} color="platinum" />
              <Text size={300} style={{ color: tokens.colorNeutralForegroundOnBrand }}>
                {currentUser.displayName}
              </Text>
            </div>
          )}
        </div>
      </div>

      {/* Tab navigation */}
      <div style={{ borderBottom: `1px solid ${tokens.colorNeutralStroke1}`, padding: '0 16px' }}>
        <TabList
          selectedValue={getActiveTab()}
          onTabSelect={handleTabSelect}
          size="medium"
        >
          <Tab value="my-work" icon={<Person24Regular />}>My Work</Tab>
          <Tab value="projects" icon={<GridDots24Regular />}>Projects</Tab>
        </TabList>
      </div>

      {/* Page content */}
      <div style={{ flex: 1, overflow: 'auto', background: tokens.colorNeutralBackground2 }}>
        {children}
      </div>
    </div>
  );
}

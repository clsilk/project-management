import { Card, Text, tokens } from '@fluentui/react-components';
import { useAuth } from '../../hooks/useAuth';

export default function HomePage() {
  const { currentUser } = useAuth();

  return (
    <div className="page-content">
      <Text as="h1" size={800} weight="semibold" block style={{ marginBottom: 16 }}>
        Welcome{currentUser ? `, ${currentUser.displayName}` : ''}
      </Text>

      <Card style={{ padding: 24 }}>
        <Text size={400} style={{ color: tokens.colorNeutralForeground2 }}>
          This is the MDI App Template. Replace this page with your application content.
        </Text>
      </Card>
    </div>
  );
}

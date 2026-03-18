import { Draggable } from '@hello-pangea/dnd';
import {
  Card, Text, Badge, Avatar, tokens,
} from '@fluentui/react-components';
import {
  CalendarLtr16Regular, Flag16Regular, Chat16Regular,
} from '@fluentui/react-icons';
import type { Task } from '../../types';

const PRIORITY_COLOR: Record<string, 'danger' | 'warning' | 'informative' | 'subtle'> = {
  critical: 'danger',
  high: 'warning',
  medium: 'informative',
  low: 'subtle',
};

interface Props {
  task: Task;
  index: number;
  onClick: (task: Task) => void;
}

export default function TaskCard({ task, index, onClick }: Props) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          style={{
            marginBottom: 8,
            ...provided.draggableProps.style,
          }}
        >
          <Card
            onClick={() => onClick(task)}
            style={{
              cursor: 'pointer',
              padding: 12,
              boxShadow: snapshot.isDragging
                ? `0 8px 24px ${tokens.colorNeutralShadowAmbient}`
                : undefined,
              opacity: snapshot.isDragging ? 0.92 : 1,
              transition: 'box-shadow 0.15s',
            }}
          >
            {/* Priority badge */}
            <div style={{ marginBottom: 6 }}>
              <Badge
                appearance="tint"
                color={PRIORITY_COLOR[task.priority] || 'subtle'}
                icon={<Flag16Regular />}
                size="small"
              >
                {task.priority}
              </Badge>
            </div>

            {/* Title */}
            <Text size={300} weight="medium" style={{ display: 'block', marginBottom: 8 }}>
              {task.title}
            </Text>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {task.dueDate && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <CalendarLtr16Regular
                      style={{ color: isOverdue ? tokens.colorPaletteRedForeground1 : tokens.colorNeutralForeground3 }}
                    />
                    <Text size={100} style={{
                      color: isOverdue ? tokens.colorPaletteRedForeground1 : tokens.colorNeutralForeground3,
                    }}>
                      {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </Text>
                  </div>
                )}
                {(task.commentCount ?? 0) > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <Chat16Regular style={{ color: tokens.colorNeutralForeground3 }} />
                    <Text size={100} style={{ color: tokens.colorNeutralForeground3 }}>
                      {task.commentCount}
                    </Text>
                  </div>
                )}
              </div>
              {task.assigneeDisplayName && (
                <Avatar
                  name={task.assigneeDisplayName}
                  size={20}
                  title={task.assigneeDisplayName}
                />
              )}
            </div>
          </Card>
        </div>
      )}
    </Draggable>
  );
}

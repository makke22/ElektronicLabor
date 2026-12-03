import { useId, useState } from 'react';
import type { DiscoverTask } from '../../content';
import { Button } from '../../ui/components/Button';
import { Card } from '../../ui/components/Card';
import { RichText } from './RichText';
import styles from './DiscoverTasks.module.css';

function TaskItem({ task, index }: { task: DiscoverTask; index: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className={styles.item}>
      <span className={styles.number} aria-hidden="true">
        {index + 1}
      </span>
      <div className={styles.body}>
        <p id={`${id}-task`} className={styles.task}>
          <RichText text={task.task} />
        </p>
        <Button
          variant="plain"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={id}
          aria-describedby={`${id}-task`}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Beobachtung ausblenden' : 'Was beobachtest du?'}
        </Button>
        <div id={id} hidden={!open} className={styles.observation}>
          <p>
            <strong>Beobachtung: </strong>
            <RichText text={task.observation} />
          </p>
        </div>
      </div>
    </li>
  );
}

/** Forscheraufträge: erst ausprobieren, dann die Beobachtung aufdecken. */
export function DiscoverTasks({
  tasks,
  title = 'Forscheraufträge',
}: {
  tasks: readonly DiscoverTask[];
  title?: string;
}) {
  const headingId = useId();
  return (
    <Card as="section" aria-labelledby={headingId} className={styles.card}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.intro}>Probier zuerst selbst aus. Dann deck auf, was du beobachten solltest.</p>
      </div>
      <ol className={styles.list}>
        {tasks.map((task, i) => (
          <TaskItem key={task.id} task={task} index={i} />
        ))}
      </ol>
    </Card>
  );
}

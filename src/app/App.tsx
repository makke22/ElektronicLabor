import { MotionConfig } from 'framer-motion';
import { useSettings } from '../store/settings';
import { AppShell } from './AppShell';
import { useApplySettings } from './useApplySettings';

export function App() {
  useApplySettings();
  const reduceMotion = useSettings((s) => s.reduceMotion);
  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <AppShell />
    </MotionConfig>
  );
}

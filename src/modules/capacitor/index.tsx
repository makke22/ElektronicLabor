import { capacitor } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { CapacitorDiscover } from './CapacitorDiscover';

export default function CapacitorModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={capacitor.explain} />;
  if (view === 'practice') return <ExerciseView templates={capacitor.exercises} moduleId={capacitor.id} />;
  return <CapacitorDiscover />;
}

import { led } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { LedDiscover } from './LedDiscover';

export default function LedModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={led.explain} />;
  if (view === 'practice') return <ExerciseView templates={led.exercises} moduleId={led.id} />;
  return <LedDiscover />;
}

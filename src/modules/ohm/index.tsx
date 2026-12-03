import { ohm } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { OhmDiscover } from './OhmDiscover';

export default function OhmModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={ohm.explain} />;
  if (view === 'practice') return <ExerciseView templates={ohm.exercises} moduleId={ohm.id} />;
  return <OhmDiscover />;
}

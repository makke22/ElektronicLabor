import { mixed } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { MixedDiscover } from './MixedDiscover';

export default function MixedModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={mixed.explain} />;
  if (view === 'practice') return <ExerciseView templates={mixed.exercises} moduleId={mixed.id} />;
  return <MixedDiscover />;
}

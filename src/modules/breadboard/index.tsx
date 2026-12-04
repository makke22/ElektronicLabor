import { breadboard } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { BreadboardDiscover } from './BreadboardDiscover';

export default function BreadboardModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={breadboard.explain} />;
  if (view === 'practice') return <ExerciseView templates={breadboard.exercises} moduleId={breadboard.id} />;
  return <BreadboardDiscover />;
}

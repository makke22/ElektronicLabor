import { parallel } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { ParallelDiscover } from './ParallelDiscover';

export default function ParallelModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={parallel.explain} />;
  if (view === 'practice') return <ExerciseView templates={parallel.exercises} moduleId={parallel.id} />;
  return <ParallelDiscover />;
}

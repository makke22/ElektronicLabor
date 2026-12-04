import { inductor } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { InductorDiscover } from './InductorDiscover';

export default function InductorModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={inductor.explain} />;
  if (view === 'practice') return <ExerciseView templates={inductor.exercises} moduleId={inductor.id} />;
  return <InductorDiscover />;
}

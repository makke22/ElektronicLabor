import { supercap } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { SupercapExperiments } from './SupercapExperiments';

export default function SupercapModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={supercap.explain} />;
  if (view === 'practice') return <ExerciseView templates={supercap.exercises} moduleId={supercap.id} />;
  return <SupercapExperiments />;
}

import { resonance } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { ResonanceDiscover } from './ResonanceDiscover';

export default function ResonanceModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={resonance.explain} />;
  if (view === 'practice') return <ExerciseView templates={resonance.exercises} moduleId={resonance.id} />;
  return <ResonanceDiscover />;
}

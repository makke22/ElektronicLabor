import { magnetfeld } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { MagnetfeldDiscover } from './MagnetfeldDiscover';

export default function MagnetfeldModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={magnetfeld.explain} />;
  if (view === 'practice') return <ExerciseView templates={magnetfeld.exercises} moduleId={magnetfeld.id} />;
  return <MagnetfeldDiscover />;
}

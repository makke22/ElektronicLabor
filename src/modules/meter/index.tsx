import { meter } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { MeterDiscover } from './MeterDiscover';

export default function MeterModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={meter.explain} />;
  if (view === 'practice') return <ExerciseView templates={meter.exercises} moduleId={meter.id} />;
  return <MeterDiscover />;
}

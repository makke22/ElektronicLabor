import { series } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { SeriesDiscover } from './SeriesDiscover';

export default function SeriesModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={series.explain} />;
  if (view === 'practice') return <ExerciseView templates={series.exercises} moduleId={series.id} />;
  return <SeriesDiscover />;
}

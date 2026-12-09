import { transformer } from '../../content';
import { ExerciseView } from '../shared/ExerciseView';
import { ExplainView } from '../shared/ExplainView';
import type { ModuleProps } from '../types';
import { TransformerDiscover } from './TransformerDiscover';

export default function TransformerModule({ view }: ModuleProps) {
  if (view === 'explain') return <ExplainView sections={transformer.explain} />;
  if (view === 'practice')
    return <ExerciseView templates={transformer.exercises} moduleId={transformer.id} />;
  return <TransformerDiscover />;
}

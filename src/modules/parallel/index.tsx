import { ModulePlaceholder } from '../ModulePlaceholder';
import type { ModuleProps } from '../types';

export default function ParallelModule({ view }: ModuleProps) {
  return <ModulePlaceholder view={view} />;
}

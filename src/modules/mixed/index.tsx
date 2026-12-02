import { ModulePlaceholder } from '../ModulePlaceholder';
import type { ModuleProps } from '../types';

export default function MixedModule({ view }: ModuleProps) {
  return <ModulePlaceholder view={view} />;
}

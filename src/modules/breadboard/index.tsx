import { ModulePlaceholder } from '../ModulePlaceholder';
import type { ModuleProps } from '../types';

export default function BreadboardModule({ view }: ModuleProps) {
  return <ModulePlaceholder view={view} />;
}

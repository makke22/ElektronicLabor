import { ModulePlaceholder } from '../ModulePlaceholder';
import type { ModuleProps } from '../types';

export default function TransformerModule({ view }: ModuleProps) {
  return <ModulePlaceholder view={view} />;
}

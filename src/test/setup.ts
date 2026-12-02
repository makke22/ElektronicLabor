import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Ohne `globals: true` räumt Testing Library nicht automatisch auf.
afterEach(cleanup);

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('draws the same mark as the logo file', () => {
  const mark = readFileSync('assets/logo/mark.svg', 'utf8').match(/<path d="(M[^"]+)"/)![1];
  expect(readFileSync('src/components/ui/Logo.tsx', 'utf8')).toContain(`d="${mark}"`);
});

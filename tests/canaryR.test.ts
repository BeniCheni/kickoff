import { expect, it } from 'vitest';

// Canary R for #460, Part F rows C5 and C6. It fails on purpose so that CI's `verify` is red.
// Not for merging.
it('fails on purpose, so that CI reports a red verify', () => {
  expect('green').toBe('red');
});

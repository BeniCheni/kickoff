import { expect, it } from 'vitest';

// Canary V for #460, Part F row P4. It fails on purpose so that CI's `verify` is red.
// Not for merging.
it('fails on purpose, so that CI reports a red verify', () => {
  expect('green').toBe('red');
});

/**
 * Property-based testing setup verification
 */

import * as fc from 'fast-check';

describe('Property-Based Testing Setup', () => {
  test('fast-check is configured correctly', () => {
    fc.assert(
      fc.property(fc.integer(), (n) => {
        return n === n; // Identity property
      }),
      { numRuns: 100 }
    );
  });

  test('fast-check can generate strings', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        return typeof s === 'string';
      }),
      { numRuns: 100 }
    );
  });

  test('fast-check can generate arrays', () => {
    fc.assert(
      fc.property(fc.array(fc.integer()), (arr) => {
        return Array.isArray(arr);
      }),
      { numRuns: 100 }
    );
  });
});

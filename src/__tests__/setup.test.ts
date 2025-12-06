/**
 * Basic setup test to verify testing framework is working
 */

describe('Testing Framework Setup', () => {
  test('Jest is configured correctly', () => {
    expect(true).toBe(true);
  });

  test('TypeScript compilation works', () => {
    const testObject: { name: string; value: number } = {
      name: 'test',
      value: 42
    };
    expect(testObject.name).toBe('test');
    expect(testObject.value).toBe(42);
  });
});

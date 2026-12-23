import { describe, it, expect } from 'vitest';
import { evaluateCondition } from '@/lib/performance/alerts';

describe('evaluateCondition', () => {
  it('gt', () => {
    expect(evaluateCondition(5, 'gt', 3)).toBe(true);
    expect(evaluateCondition(3, 'gt', 3)).toBe(false);
  });
  it('lt', () => {
    expect(evaluateCondition(2, 'lt', 3)).toBe(true);
    expect(evaluateCondition(3, 'lt', 3)).toBe(false);
  });
  it('eq', () => {
    expect(evaluateCondition(3, 'eq', 3)).toBe(true);
    expect(evaluateCondition(4, 'eq', 3)).toBe(false);
  });
  it('gte', () => {
    expect(evaluateCondition(3, 'gte', 3)).toBe(true);
    expect(evaluateCondition(2, 'gte', 3)).toBe(false);
  });
  it('lte', () => {
    expect(evaluateCondition(3, 'lte', 3)).toBe(true);
    expect(evaluateCondition(4, 'lte', 3)).toBe(false);
  });
});

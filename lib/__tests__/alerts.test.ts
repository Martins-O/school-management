import { describe, it, expect } from 'vitest';
import { evaluateCondition } from '../lib/performance/alerts';

describe('Alert Conditions', () => {
  it('should evaluate gt correctly', () => {
    expect(evaluateCondition(10, 'gt', 5)).toBe(true);
    expect(evaluateCondition(5, 'gt', 5)).toBe(false);
    expect(evaluateCondition(3, 'gt', 5)).toBe(false);
  });

  it('should evaluate lt correctly', () => {
    expect(evaluateCondition(3, 'lt', 5)).toBe(true);
    expect(evaluateCondition(5, 'lt', 5)).toBe(false);
    expect(evaluateCondition(10, 'lt', 5)).toBe(false);
  });

  it('should evaluate eq correctly', () => {
    expect(evaluateCondition(5, 'eq', 5)).toBe(true);
    expect(evaluateCondition(4, 'eq', 5)).toBe(false);
  });

  it('should evaluate gte correctly', () => {
    expect(evaluateCondition(5, 'gte', 5)).toBe(true);
    expect(evaluateCondition(6, 'gte', 5)).toBe(true);
    expect(evaluateCondition(4, 'gte', 5)).toBe(false);
  });

  it('should evaluate lte correctly', () => {
    expect(evaluateCondition(5, 'lte', 5)).toBe(true);
    expect(evaluateCondition(4, 'lte', 5)).toBe(true);
    expect(evaluateCondition(6, 'lte', 5)).toBe(false);
  });
});

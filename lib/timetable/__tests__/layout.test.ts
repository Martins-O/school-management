import { describe, it, expect } from 'vitest';
import { timeToMin, layoutDayEvents } from '@/lib/timetable/layout';

describe('timeToMin', () => {
  it('converts HH:MM to minutes', () => {
    expect(timeToMin('08:00')).toBe(480);
    expect(timeToMin('09:30')).toBe(570);
    expect(timeToMin('00:00')).toBe(0);
    expect(timeToMin('23:59')).toBe(1439);
  });
});

describe('layoutDayEvents', () => {
  it('returns empty map for no events', () => {
    expect(layoutDayEvents([]).size).toBe(0);
  });

  it('assigns single event to col 0 with 1 column', () => {
    const m = layoutDayEvents([{ _id: 'a', startTime: '08:00', endTime: '09:00' }]);
    expect(m.get('a')).toEqual({ col: 0, numCols: 1 });
  });

  it('puts non-overlapping events in same lane (numCols 1)', () => {
    const m = layoutDayEvents([
      { _id: 'a', startTime: '08:00', endTime: '09:00' },
      { _id: 'b', startTime: '09:00', endTime: '10:00' },
    ]);
    expect(m.get('a')).toEqual({ col: 0, numCols: 1 });
    expect(m.get('b')).toEqual({ col: 0, numCols: 1 });
  });

  it('puts overlapping events side by side', () => {
    const m = layoutDayEvents([
      { _id: 'a', startTime: '08:00', endTime: '09:30' },
      { _id: 'b', startTime: '09:00', endTime: '10:00' },
    ]);
    expect(m.get('a')?.numCols).toBe(2);
    expect(m.get('b')?.numCols).toBe(2);
    expect(m.get('a')?.col).not.toBe(m.get('b')?.col);
  });

  it('handles three-way overlap', () => {
    const m = layoutDayEvents([
      { _id: 'a', startTime: '08:00', endTime: '10:00' },
      { _id: 'b', startTime: '08:30', endTime: '09:30' },
      { _id: 'c', startTime: '09:00', endTime: '10:30' },
    ]);
    expect(m.get('a')?.numCols).toBeGreaterThanOrEqual(2);
    expect(m.get('b')?.numCols).toBeGreaterThanOrEqual(2);
    expect(m.get('c')?.numCols).toBeGreaterThanOrEqual(2);
  });

  it('resets lanes between non-overlapping clusters', () => {
    const m = layoutDayEvents([
      { _id: 'a', startTime: '08:00', endTime: '09:00' },
      { _id: 'b', startTime: '08:30', endTime: '09:30' },
      { _id: 'c', startTime: '10:00', endTime: '11:00' },
    ]);
    // c is in a separate cluster -> single column
    expect(m.get('c')).toEqual({ col: 0, numCols: 1 });
  });
});

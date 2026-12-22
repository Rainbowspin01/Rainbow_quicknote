import { describe, expect, it } from 'vitest';
import { EXPENSE_FILTER_OPTIONS, FILTER_OPTIONS } from '../src/types/note';
import {
  computeSwipeDragOffset,
  computeSwipeDragOpacity,
  getAdjacentOption,
  getTransitionDirection,
  resolveHorizontalSwipe,
} from '../src/utils/swipe';

describe('swipe utils', () => {
  it('resolves clear left swipe as next and right swipe as prev', () => {
    expect(resolveHorizontalSwipe({ dx: -72, dy: 10, durationMs: 220 })).toBe('next');
    expect(resolveHorizontalSwipe({ dx: 68, dy: -8, durationMs: 300 })).toBe('prev');
  });

  it('supports quick short flick gestures', () => {
    expect(resolveHorizontalSwipe({ dx: -36, dy: 4, durationMs: 180 })).toBe('next');
    expect(resolveHorizontalSwipe({ dx: -36, dy: 4, durationMs: 420 })).toBeNull();
  });

  it('ignores vertical scrolling, diagonal drags, tiny jitter, and overly slow drags', () => {
    expect(resolveHorizontalSwipe({ dx: -18, dy: -90, durationMs: 200 })).toBeNull();
    expect(resolveHorizontalSwipe({ dx: -52, dy: 45, durationMs: 200 })).toBeNull();
    expect(resolveHorizontalSwipe({ dx: 20, dy: 0, durationMs: 100 })).toBeNull();
    expect(resolveHorizontalSwipe({ dx: -80, dy: 0, durationMs: 950 })).toBeNull();
  });

  it('steps through note filter tabs and stops at boundaries', () => {
    expect(getAdjacentOption(FILTER_OPTIONS, 'all', 'prev')).toBeNull();
    expect(getAdjacentOption(FILTER_OPTIONS, 'all', 'next')).toBe('todo');
    expect(getAdjacentOption(FILTER_OPTIONS, 'todo', 'next')).toBe('idea');
    expect(getAdjacentOption(FILTER_OPTIONS, 'idea', 'prev')).toBe('todo');
    expect(getAdjacentOption(FILTER_OPTIONS, 'memo', 'next')).toBeNull();
  });

  it('steps through expense filter tabs and stops at boundaries', () => {
    expect(getAdjacentOption(EXPENSE_FILTER_OPTIONS, 'all', 'next')).toBe('food');
    expect(getAdjacentOption(EXPENSE_FILTER_OPTIONS, 'food', 'next')).toBe('daily');
    expect(getAdjacentOption(EXPENSE_FILTER_OPTIONS, 'daily', 'prev')).toBe('food');
    expect(getAdjacentOption(EXPENSE_FILTER_OPTIONS, 'other', 'next')).toBeNull();
  });

  it('applies softer drag offset when target exists and tighter resistance at edges', () => {
    const withTarget = Math.abs(computeSwipeDragOffset(-100, true, true));
    const atBoundary = Math.abs(computeSwipeDragOffset(-100, true, false));
    expect(withTarget).toBeGreaterThan(atBoundary);
    expect(atBoundary).toBeLessThanOrEqual(12);
    expect(withTarget).toBeLessThanOrEqual(28);
  });

  it('infers tab transition direction and softens drag opacity progressively', () => {
    expect(getTransitionDirection(FILTER_OPTIONS, 'all', 'idea')).toBe('next');
    expect(getTransitionDirection(FILTER_OPTIONS, 'memo', 'todo')).toBe('prev');
    expect(getTransitionDirection(FILTER_OPTIONS, 'todo', 'todo')).toBeNull();

    expect(computeSwipeDragOpacity(0)).toBe(1);
    expect(computeSwipeDragOpacity(-14)).toBeLessThan(1);
    expect(computeSwipeDragOpacity(-28)).toBeCloseTo(0.58, 2);
  });
});

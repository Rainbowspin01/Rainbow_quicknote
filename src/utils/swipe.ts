export type SwipeDirection = 'prev' | 'next';

export interface SwipeEvaluationInput {
  dx: number;
  dy: number;
  durationMs: number;
}

const MIN_DISTANCE_PX = 48;
const QUICK_FLICK_DISTANCE_PX = 32;
const QUICK_FLICK_MAX_MS = 260;
const MAX_DURATION_MS = 800;
const HORIZONTAL_DOMINANCE_RATIO = 1.35;

/**
 * 判定一次手势是否构成有效的水平切页滑动：
 * - 手指向左滑（dx < 0）切换至下一项（'next'）
 * - 手指向右滑（dx > 0）切换至上一项（'prev'）
 * - 纵向滚动或斜向误触返回 null，防止干扰列表上下滚动
 */
export function resolveHorizontalSwipe({
  dx,
  dy,
  durationMs,
}: SwipeEvaluationInput): SwipeDirection | null {
  if (durationMs < 0 || durationMs > MAX_DURATION_MS) {
    return null;
  }

  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absX <= absY * HORIZONTAL_DOMINANCE_RATIO) {
    return null;
  }

  const isQuickFlick = durationMs <= QUICK_FLICK_MAX_MS && absX >= QUICK_FLICK_DISTANCE_PX;
  if (absX < MIN_DISTANCE_PX && !isQuickFlick) {
    return null;
  }

  return dx < 0 ? 'next' : 'prev';
}

/**
 * 在有序二级导览列表中按方向获取相邻选项；到达首/尾边界时返回 null（不循环回绕）。
 */
export function getAdjacentOption<T extends string>(
  options: readonly { key: T }[],
  currentKey: T,
  direction: SwipeDirection,
): T | null {
  const currentIndex = options.findIndex((option) => option.key === currentKey);
  if (currentIndex === -1) {
    return null;
  }

  const nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
  if (nextIndex < 0 || nextIndex >= options.length) {
    return null;
  }

  return options[nextIndex].key;
}

/**
 * 根据两个标签在有序列表中的相对位置推断切换方向。
 */
export function getTransitionDirection<T extends string>(
  options: readonly { key: T }[],
  fromKey: T,
  toKey: T,
): SwipeDirection | null {
  const fromIndex = options.findIndex((option) => option.key === fromKey);
  const toIndex = options.findIndex((option) => option.key === toKey);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return null;
  }
  return toIndex > fromIndex ? 'next' : 'prev';
}

/**
 * 计算拖拽过程中的温和跟手位移（有相邻页时轻柔跟手，到达边界时提供更紧的阻尼回弹感）。
 */
export function computeSwipeDragOffset(
  dx: number,
  canSwipePrev: boolean,
  canSwipeNext: boolean,
): number {
  const movingToNext = dx < 0;
  const hasTarget = movingToNext ? canSwipeNext : canSwipePrev;
  const damping = hasTarget ? 0.24 : 0.1;
  const maxOffset = hasTarget ? 28 : 12;
  const raw = dx * damping;
  return Math.max(-maxOffset, Math.min(maxOffset, raw));
}

/**
 * 拖拽过程中随水平位移柔和降低不透明度，使松手后的淡出衔接自然无跳变。
 */
export function computeSwipeDragOpacity(dragOffsetX: number): number {
  const progress = Math.min(1, Math.abs(dragOffsetX) / 28);
  return Number((1 - progress * 0.42).toFixed(3));
}

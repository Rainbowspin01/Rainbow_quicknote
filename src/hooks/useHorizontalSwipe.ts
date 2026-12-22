import { useCallback, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import {
  computeSwipeDragOffset,
  resolveHorizontalSwipe,
  type SwipeDirection,
} from '../utils/swipe';

interface UseHorizontalSwipeOptions {
  enabled?: boolean;
  canSwipePrev: boolean;
  canSwipeNext: boolean;
  onSwipe: (direction: SwipeDirection) => void;
}

interface ActiveGesture {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  axis: 'pending' | 'horizontal' | 'vertical';
}

function isIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('input, textarea, select, [contenteditable="true"], [data-no-swipe="true"]'),
  );
}

/**
 * 为主内容区提供移动端友好的水平左右滑动切页能力：
 * - 纵向滑动超过阈值立即锁定为垂直滚动，绝不阻断列表滚动
 * - 水平滑动提供克制的跟手阻尼反馈，抬手后按方向回调切换二级导览
 * - 兼容真实移动端触屏与桌面端指针拖拽预览，并在触发滑动后拦截尾随 click 防止误点卡片
 */
export function useHorizontalSwipe({
  enabled = true,
  canSwipePrev,
  canSwipeNext,
  onSwipe,
}: UseHorizontalSwipeOptions) {
  const gestureRef = useRef<ActiveGesture | null>(null);
  const suppressNextClickRef = useRef(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDraggingHorizontal, setIsDraggingHorizontal] = useState(false);

  const resetGesture = useCallback(() => {
    gestureRef.current = null;
    setIsDraggingHorizontal(false);
    setDragOffsetX(0);
  }, []);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!e.isPrimary) return;
      if (isIgnoredTarget(e.target)) return;

      gestureRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startTime: Date.now(),
        axis: 'pending',
      };
    },
    [enabled],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== e.pointerId) return;

      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (gesture.axis === 'pending') {
        if (absX < 10 && absY < 10) return;
        if (absY >= absX) {
          gesture.axis = 'vertical';
          return;
        }
        if (absX > absY * 1.2) {
          gesture.axis = 'horizontal';
          setIsDraggingHorizontal(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // 忽略不支持 pointer capture 的环境
          }
        } else {
          return;
        }
      }

      if (gesture.axis === 'horizontal') {
        setDragOffsetX(computeSwipeDragOffset(dx, canSwipePrev, canSwipeNext));
      }
    },
    [canSwipePrev, canSwipeNext],
  );

  const finishGesture = useCallback(
    (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== e.pointerId) return;

      const wasHorizontal = gesture.axis === 'horizontal';
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      const durationMs = Date.now() - gesture.startTime;

      if (wasHorizontal) {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // 忽略释放异常
        }
      }

      resetGesture();

      if (cancelled || !wasHorizontal) return;

      // 水平滑动达到可见位移后拦截尾随 click，避免放手时误打开卡片编辑弹窗
      if (Math.abs(dx) >= 24) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
      }

      const direction = resolveHorizontalSwipe({ dx, dy, durationMs });
      if (!direction) return;
      if (direction === 'next' && !canSwipeNext) return;
      if (direction === 'prev' && !canSwipePrev) return;

      onSwipe(direction);
    },
    [canSwipeNext, canSwipePrev, onSwipe, resetGesture],
  );

  const onPointerUp = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      finishGesture(e, false);
    },
    [finishGesture],
  );

  const onPointerCancel = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      finishGesture(e, true);
    },
    [finishGesture],
  );

  const onClickCapture = useCallback((e: MouseEvent<HTMLElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  return {
    dragOffsetX,
    isDraggingHorizontal,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onClickCapture,
    },
  };
}

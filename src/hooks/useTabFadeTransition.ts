import { useEffect, useRef, useState } from 'react';
import { getTransitionDirection, type SwipeDirection } from '../utils/swipe';

export type FadePhase = 'idle' | 'out' | 'in';

interface UseTabFadeTransitionOptions {
  fadeOutMs?: number;
  fadeInMs?: number;
}

/**
 * 两段式柔和淡出 → 切换内容 → 淡入过渡 Hook：
 * - 顶部/筛选胶囊立即响应 targetKey（零延迟感）
 * - 内容区先平滑淡出（默认 110ms），再切换展示内容并配合极轻微方向感淡入（默认 220ms）
 * - 连续快速切换时自动取消旧定时器，始终平滑收敛到最新目标，避免闪烁或卡住
 */
export function useTabFadeTransition<T extends string>(
  targetKey: T,
  options: readonly { key: T }[],
  { fadeOutMs = 110, fadeInMs = 220 }: UseTabFadeTransitionOptions = {},
) {
  const [renderedKey, setRenderedKey] = useState<T>(targetKey);
  const [phase, setPhase] = useState<FadePhase>('idle');
  const [direction, setDirection] = useState<SwipeDirection | null>(null);
  const [enterSeq, setEnterSeq] = useState(0);

  const renderedKeyRef = useRef(renderedKey);
  renderedKeyRef.current = renderedKey;

  const outTimerRef = useRef<number | null>(null);
  const inTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (outTimerRef.current !== null) {
        window.clearTimeout(outTimerRef.current);
        outTimerRef.current = null;
      }
      if (inTimerRef.current !== null) {
        window.clearTimeout(inTimerRef.current);
        inTimerRef.current = null;
      }
    };

    clearTimers();

    if (targetKey === renderedKeyRef.current) {
      setPhase('idle');
      return clearTimers;
    }

    const nextDirection = getTransitionDirection(options, renderedKeyRef.current, targetKey);
    setDirection(nextDirection);
    setPhase('out');

    outTimerRef.current = window.setTimeout(() => {
      outTimerRef.current = null;
      renderedKeyRef.current = targetKey;
      setRenderedKey(targetKey);
      setPhase('in');
      setEnterSeq((seq) => seq + 1);

      inTimerRef.current = window.setTimeout(() => {
        inTimerRef.current = null;
        setPhase('idle');
      }, fadeInMs);
    }, fadeOutMs);

    return clearTimers;
  }, [targetKey, options, fadeOutMs, fadeInMs]);

  return {
    renderedKey,
    phase,
    direction,
    enterSeq,
  };
}
